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

function quantize(rgb, lookup) {
  const indices = new Uint8Array(rgb.length / 3);
  for (let pixel = 0; pixel < indices.length; pixel += 1) {
    const offset = pixel * 3;
    const key = (rgb[offset] >> 3) << 10 | (rgb[offset + 1] >> 3) << 5 | (rgb[offset + 2] >> 3);
    indices[pixel] = lookup[key];
  }
  return indices;
}

function makePalette(frames) {
  const binCount = 32 * 32 * 32;
  const counts = new Uint32Array(binCount);
  const redSums = new Float64Array(binCount);
  const greenSums = new Float64Array(binCount);
  const blueSums = new Float64Array(binCount);

  for (const frame of frames) {
    for (let offset = 0; offset < frame.length; offset += 3) {
      const red = frame[offset];
      const green = frame[offset + 1];
      const blue = frame[offset + 2];
      const key = (red >> 3) << 10 | (green >> 3) << 5 | (blue >> 3);
      counts[key] += 1;
      redSums[key] += red;
      greenSums[key] += green;
      blueSums[key] += blue;
    }
  }

  const entries = [];
  for (let key = 0; key < binCount; key += 1) {
    if (!counts[key]) continue;
    entries.push({
      count: counts[key],
      red: redSums[key] / counts[key],
      green: greenSums[key] / counts[key],
      blue: blueSums[key] / counts[key],
    });
  }

  const boxes = [entries];
  while (boxes.length < 253) {
    let chosenIndex = -1;
    let chosenChannel = "red";
    let chosenScore = -1;

    for (let index = 0; index < boxes.length; index += 1) {
      const box = boxes[index];
      if (box.length < 2) continue;
      const ranges = ["red", "green", "blue"].map((channel) => {
        let min = 255;
        let max = 0;
        for (const entry of box) {
          min = Math.min(min, entry[channel]);
          max = Math.max(max, entry[channel]);
        }
        return { channel, range: max - min };
      });
      const widest = ranges.reduce((best, current) => current.range > best.range ? current : best);
      const score = widest.range * box.reduce((sum, entry) => sum + entry.count, 0);
      if (score > chosenScore) {
        chosenScore = score;
        chosenIndex = index;
        chosenChannel = widest.channel;
      }
    }

    if (chosenIndex < 0) break;
    const box = boxes[chosenIndex].sort((left, right) => left[chosenChannel] - right[chosenChannel]);
    const halfWeight = box.reduce((sum, entry) => sum + entry.count, 0) / 2;
    let weight = 0;
    let split = 1;
    for (; split < box.length; split += 1) {
      weight += box[split - 1].count;
      if (weight >= halfWeight) break;
    }
    boxes.splice(chosenIndex, 1, box.slice(0, split), box.slice(split));
  }

  const colors = [[123, 91, 154], [216, 120, 165], [255, 250, 255]];
  for (const box of boxes) {
    const weight = box.reduce((sum, entry) => sum + entry.count, 0);
    const red = box.reduce((sum, entry) => sum + entry.red * entry.count, 0) / weight;
    const green = box.reduce((sum, entry) => sum + entry.green * entry.count, 0) / weight;
    const blue = box.reduce((sum, entry) => sum + entry.blue * entry.count, 0) / weight;
    colors.push([Math.round(red), Math.round(green), Math.round(blue)]);
  }

  const palette = Buffer.alloc(256 * 3);
  colors.slice(0, 256).forEach((color, index) => {
    palette[index * 3] = color[0];
    palette[index * 3 + 1] = color[1];
    palette[index * 3 + 2] = color[2];
  });

  const lookup = new Uint8Array(binCount);
  for (let key = 0; key < binCount; key += 1) {
    const red = (key >> 10) * 8 + 4;
    const green = (key >> 5 & 31) * 8 + 4;
    const blue = (key & 31) * 8 + 4;
    let bestIndex = 0;
    let bestDistance = Infinity;
    for (let index = 0; index < Math.min(colors.length, 256); index += 1) {
      const color = colors[index];
      const distance = (red - color[0]) ** 2 + (green - color[1]) ** 2 + (blue - color[2]) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }
    lookup[key] = bestIndex;
  }
  return { palette, lookup };
}

function encodeLzw(indices) {
  const minimumCodeSize = 8;
  const clearCode = 1 << minimumCodeSize;
  const endCode = clearCode + 1;
  const output = [];
  let accumulator = 0;
  let bitCount = 0;

  function writeCode(code) {
    accumulator |= code << bitCount;
    bitCount += minimumCodeSize + 1;
    while (bitCount >= 8) {
      output.push(accumulator & 255);
      accumulator >>>= 8;
      bitCount -= 8;
    }
  }

  // Literal-only blocks keep every code at 9 bits. Clear the decoder dictionary
  // before it reaches the 10-bit boundary, avoiding browser-specific LZW drift.
  const literalBlockLength = 200;
  for (let start = 0; start < indices.length; start += literalBlockLength) {
    writeCode(clearCode);
    const end = Math.min(start + literalBlockLength, indices.length);
    for (let index = start; index < end; index += 1) writeCode(indices[index]);
  }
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
  const { palette, lookup } = makePalette(frames);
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
      dataSubBlocks(encodeLzw(quantize(frame, lookup))),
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
