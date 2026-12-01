/**
 * Minimal EXIF GPS reader for JPEG photos (Phase 1 Media + Geo).
 * Returns { lat, lng } when GPS IFD is present, otherwise null.
 */
function readUint16(view, offset, little) {
  return little ? view.getUint16(offset, true) : view.getUint16(offset, false);
}

function readUint32(view, offset, little) {
  return little ? view.getUint32(offset, true) : view.getUint32(offset, false);
}

function readRational(view, offset, little) {
  const num = readUint32(view, offset, little);
  const den = readUint32(view, offset + 4, little);
  return den ? num / den : 0;
}

function toDecimal(deg, min, sec, ref) {
  let value = deg + min / 60 + sec / 3600;
  if (ref === 'S' || ref === 'W') value = -value;
  return value;
}

export async function extractGpsFromImage(file) {
  if (!file) return null;

  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return null;

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    const size = view.getUint16(offset + 2);
    if (marker === 0xe1) {
      const start = offset + 4;
      if (view.byteLength < start + 6) return null;
      const header = String.fromCharCode(
        view.getUint8(start),
        view.getUint8(start + 1),
        view.getUint8(start + 2),
        view.getUint8(start + 3)
      );
      if (header !== 'Exif') return null;
      return parseExifGps(view, start + 6);
    }
    if (marker === 0xda) break;
    offset += 2 + size;
  }
  return null;
}

function parseExifGps(view, tiffOffset) {
  const little = String.fromCharCode(view.getUint8(tiffOffset), view.getUint8(tiffOffset + 1)) === 'II';
  const ifd0 = tiffOffset + readUint32(view, tiffOffset + 4, little);
  const gpsOffset = findTagOffset(view, ifd0, tiffOffset, little, 0x8825);
  if (!gpsOffset) return null;

  const gpsIfd = tiffOffset + gpsOffset;
  const latVals = findTagRationals(view, gpsIfd, tiffOffset, little, 0x0002);
  const latRef = findTagAscii(view, gpsIfd, tiffOffset, little, 0x0001);
  const lngVals = findTagRationals(view, gpsIfd, tiffOffset, little, 0x0004);
  const lngRef = findTagAscii(view, gpsIfd, tiffOffset, little, 0x0003);
  if (!latVals || !lngVals || !latRef || !lngRef) return null;

  const lat = toDecimal(latVals[0], latVals[1], latVals[2], latRef);
  const lng = toDecimal(lngVals[0], lngVals[1], lngVals[2], lngRef);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

function findTagOffset(view, ifd, tiffOffset, little, tagId) {
  const count = readUint16(view, ifd, little);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    const tag = readUint16(view, entry, little);
    if (tag === tagId) {
      return readUint32(view, entry + 8, little);
    }
  }
  return null;
}

function findTagAscii(view, ifd, tiffOffset, little, tagId) {
  const count = readUint16(view, ifd, little);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    const tag = readUint16(view, entry, little);
    if (tag === tagId) {
      const valueOffset = entry + 8;
      return String.fromCharCode(view.getUint8(valueOffset));
    }
  }
  return null;
}

function findTagRationals(view, ifd, tiffOffset, little, tagId) {
  const count = readUint16(view, ifd, little);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    const tag = readUint16(view, entry, little);
    if (tag === tagId) {
      const dataOffset = tiffOffset + readUint32(view, entry + 8, little);
      return [
        readRational(view, dataOffset, little),
        readRational(view, dataOffset + 8, little),
        readRational(view, dataOffset + 16, little),
      ];
    }
  }
  return null;
}
