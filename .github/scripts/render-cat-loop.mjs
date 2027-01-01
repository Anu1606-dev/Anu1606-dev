import { readFile, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const sourcePath = "assets/cat-video-poster.png";
const outputPath = "assets/cat-coding-loop.gif";
const framesCount = 12;
const frameDelay = 12;

function paeth(left, above, upperLeft) {
  const estimate = left + above - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const aboveDistance = Math.abs(estimate - above);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= aboveDistance && leftDistance <= upperLeftDistance) return left;
  if (aboveDistance <= upperLeftDistance) return above;
  return upperLeft;
}

function decodeRgbPng(png) {
  if (!png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("Expected a PNG image.");
  let width;
  let height;
  let bitDepth;
  let colorType;
  const imageData = [];

  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("ascii", offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") {
      imageData.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += length + 12;
  }

  if (bitDepth !== 8 || colorType !== 2) throw new Error("Expected an 8-bit RGB PNG.");
  const bytesPerPixel = 3;
  const rowLength = width * bytesPerPixel;
  const compressed = inflateSync(Buffer.concat(imageData));
  const pixels = Buffer.alloc(rowLength * height);

  for (let y = 0; y < height; y += 1) {
    const inputOffset = y * (rowLength + 1);
    const outputOffset = y * rowLength;
    const filter = compressed[inputOffset];
    for (let x = 0; x < rowLength; x += 1) {
      const raw = compressed[inputOffset + 1 + x];
      const left = x >= bytesPerPixel ? pixels[outputOffset + x - bytesPerPixel] : 0;
      const above = y ? pixels[outputOffset + x - rowLength] : 0;
      const upperLeft = y && x >= bytesPerPixel ? pixels[outputOffset + x - rowLength - bytesPerPixel] : 0;
      let value = raw;
      if (filter === 1) value += left;
      else if (filter === 2) value += above;
      else if (filter === 3) value += Math.floor((left + above) / 2);
      else if (filter === 4) value += paeth(left, above, upperLeft);
      else if (filter !== 0) throw new Error(`Unsupported PNG filter ${filter}.`);
      pixels[outputOffset + x] = value & 255;
    }
  }

  return { width, height, pixels };
}

function blendPixel(frame, width, height, x, y, color, opacity = 1) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const offset = (y * width + x) * 3;
  for (let channel = 0; channel < 3; channel += 1) {
    frame[offset + channel] = Math.round(frame[offset + channel] * (1 - opacity) + color[channel] * opacity);
  }
}

function drawLine(frame, width, height, x0, y0, x1, y1, color, opacity = 1) {
  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;
  while (true) {
    blendPixel(frame, width, height, x0, y0, color, opacity);
    if (x0 === x1 && y0 === y1) break;
    const doubled = 2 * error;
    if (doubled >= dy) { error += dy; x0 += sx; }
    if (doubled <= dx) { error += dx; y0 += sy; }
  }
}

function drawSparkle(frame, width, height, x, y, radius, opacity) {
  const color = [255, 250, 255];
  for (let step = -radius; step <= radius; step += 1) {
    blendPixel(frame, width, height, x + step, y, color, opacity * (1 - Math.abs(step) / (radius + 1) * .35));
    blendPixel(frame, width, height, x, y + step, color, opacity * (1 - Math.abs(step) / (radius + 1) * .35));
  }
}

function makeFrame(base, width, height, frameIndex) {
  const frame = Buffer.from(base);
  const code = [123, 91, 154];
  const caretX = 454;
  const caretY = 246;
  drawLine(frame, width, height, caretX, caretY, caretX + 4, caretY + 4, code, .78);
  drawLine(frame, width, height, caretX + 4, caretY + 4, caretX, caretY + 8, code, .78);
  drawLine(frame, width, height, caretX + 8, caretY + 8, caretX + 13, caretY + 8, code, .78);
  if (frameIndex % 2 === 0) {
    for (let y = caretY + 1; y <= caretY + 8; y += 1) blendPixel(frame, width, height, caretX + 17, y, [216, 120, 165], .9);
  }

  const phase = (Math.sin((frameIndex / framesCount) * Math.PI * 2) + 1) / 2;
  drawSparkle(frame, width, height, 680, 78, 3 + Math.round(phase * 2), .2 + phase * .65);
  drawSparkle(frame, width, height, 656, 145, 2, .15 + (1 - phase) * .45);
  return frame;
}

function quantize332(rgb) {
  const indices = new Uint8Array(rgb.length / 3);
  for (let pixel = 0; pixel < indices.length; pixel += 1) {
    const offset = pixel * 3;
    indices[pixel] = (rgb[offset] >> 5) << 5 | (rgb[offset + 1] >> 5) << 2 | (rgb[offset + 2] >> 6);
  }
  return indices;
}

function makePalette() {
  const palette = Buffer.alloc(256 * 3);
  for (let red = 0; red < 8; red += 1) {
    for (let green = 0; green < 8; green += 1) {
      for (let blue = 0; blue < 4; blue += 1) {
        const index = (red << 5) | (green << 2) | blue;
        palette[index * 3] = Math.round(red * 255 / 7);
        palette[index * 3 + 1] = Math.round(green * 255 / 7);
        palette[index * 3 + 2] = Math.round(blue * 255 / 3);
      }
    }
  }
  return palette;
}

function encodeLzw(indices) {
  const minimumCodeSize = 8;
  const clearCode = 1 << minimumCodeSize;
  const endCode = clearCode + 1;
  const output = [];
  let accumulator = 0;
  let bitCount = 0;
  let codeSize = minimumCodeSize + 1;
  let nextCode = endCode + 1;
  let dictionary = new Map();

  function writeCode(code) {
    accumulator |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      output.push(accumulator & 255);
      accumulator >>>= 8;
      bitCount -= 8;
    }
  }

  function resetDictionary() {
    dictionary = new Map();
    codeSize = minimumCodeSize + 1;
    nextCode = endCode + 1;
  }

  writeCode(clearCode);
  let prefix = indices[0];
  for (let index = 1; index < indices.length; index += 1) {
    const symbol = indices[index];
    const key = prefix * 256 + symbol;
    const found = dictionary.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }

    writeCode(prefix);
    if (nextCode < 4096) {
      dictionary.set(key, nextCode);
      nextCode += 1;
      if (nextCode === (1 << codeSize) && codeSize < 12) codeSize += 1;
    } else {
      writeCode(clearCode);
      resetDictionary();
    }
    prefix = symbol;
  }
  writeCode(prefix);
  writeCode(endCode);
  if (bitCount) output.push(accumulator & 255);
  return Buffer.from(output);
}

function littleEndian16(value) {
  return Buffer.from([value & 255, value >> 8 & 255]);
}

function dataSubBlocks(data) {
  const blocks = [];
  for (let offset = 0; offset < data.length; offset += 255) {
    const block = data.subarray(offset, offset + 255);
    blocks.push(Buffer.from([block.length]), block);
  }
  blocks.push(Buffer.from([0]));
  return Buffer.concat(blocks);
}

function encodeGif(width, height, frames) {
  const palette = makePalette();
  const parts = [
    Buffer.from("GIF89a", "ascii"),
    littleEndian16(width), littleEndian16(height),
    Buffer.from([0xf7, 0, 0]),
    palette,
    Buffer.from([0x21, 0xff, 0x0b]), Buffer.from("NETSCAPE2.0", "ascii"),
    Buffer.from([0x03, 0x01, 0x00, 0x00, 0x00]),
  ];

  for (const frame of frames) {
    parts.push(
      Buffer.from([0x21, 0xf9, 0x04, 0x00]),
      littleEndian16(frameDelay),
      Buffer.from([0x00, 0x00]),
      Buffer.from([0x2c]),
      littleEndian16(0), littleEndian16(0), littleEndian16(width), littleEndian16(height),
      Buffer.from([0x00, 0x08]),
      dataSubBlocks(encodeLzw(quantize332(frame))),
    );
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

const png = await readFile(sourcePath);
const source = decodeRgbPng(png);
const frames = Array.from({ length: framesCount }, (_, index) => makeFrame(source.pixels, source.width, source.height, index));
const gif = encodeGif(source.width, source.height, frames);
await writeFile(outputPath, gif);
console.log(`Created ${outputPath} (${gif.length.toLocaleString("en-US")} bytes).`);
