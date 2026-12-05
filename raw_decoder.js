/**
 * BlueDot — Offline RAW & Sony A7R III (.ARW) Decoder + EXIF Reader
 * Supports:
 * - Sony A7R III (.ARW): 14-bit Uncompressed & ARW 2.3 Lossy Compressed (Compression=32767)
 * - Uncompressed Bayer .DNG (14/16-bit)
 * - Fast EXIF parsing (ISO, Shutter Speed, FNumber, FocalLength, LensModel, Camera, Date, Orientation) for RAW & JPEG
 * - High-res embedded JPEG fallback for CR2, CR3, NEF, RAF, ORF, RW2, etc.
 */
(function (global) {
  'use strict';

  const RAW_EXT_RE = /\.(arw|dng|cr2|cr3|nef|nrw|raf|orf|rw2|srw|pef)$/i;

  function isRawFile(file) {
    if (!file) return false;
    if (RAW_EXT_RE.test(file.name || '')) return true;
    const t = (file.type || '').toLowerCase();
    return t.includes('raw') || t.includes('arw') || t.includes('dng');
  }

  function readU16(view, off, le) {
    return (off >= 0 && off + 2 <= view.byteLength) ? view.getUint16(off, le) : 0;
  }

  function readU32(view, off, le) {
    return (off >= 0 && off + 4 <= view.byteLength) ? view.getUint32(off, le) : 0;
  }

  function readAscii(bytes, off, len) {
    let out = '';
    const end = Math.min(bytes.length, off + len);
    for (let i = off; i < end; i++) {
      const ch = bytes[i];
      if (ch === 0) break;
      out += String.fromCharCode(ch);
    }
    return out.trim();
  }

  function readRational(view, off, le) {
    const num = readU32(view, off, le);
    const den = readU32(view, off + 4, le);
    return den > 0 ? num / den : 0;
  }

  // ---------- TIFF / EXIF IFD Walker ----------

  const TYPE_SIZES = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

  function readIFD(view, bytes, tiffBase, ifdRelOff, le) {
    const absOff = tiffBase + ifdRelOff;
    if (absOff < 0 || absOff + 2 > view.byteLength) return { entries: {}, nextIfd: 0 };
    const count = readU16(view, absOff, le);
    if (count > 300) return { entries: {}, nextIfd: 0 };

    const entries = {};
    for (let i = 0; i < count; i++) {
      const eOff = absOff + 2 + i * 12;
      if (eOff + 12 > view.byteLength) break;
      const tag = readU16(view, eOff, le);
      const type = readU16(view, eOff + 2, le);
      const cnt = readU32(view, eOff + 4, le);
      const elemSize = TYPE_SIZES[type] || 1;
      const byteCount = cnt * elemSize;
      const valOff = byteCount <= 4 ? (eOff + 8) : (tiffBase + readU32(view, eOff + 8, le));
      if (valOff < 0 || valOff + Math.min(byteCount, 64) > view.byteLength) continue;

      const rawU32 = readU32(view, eOff + 8, le);
      let value;
      if (type === 2) {
        value = readAscii(bytes, valOff, cnt);
      } else if (type === 3 || type === 8) {
        if (cnt === 1) value = readU16(view, valOff, le);
        else {
          value = [];
          for (let k = 0; k < Math.min(cnt, 16); k++) value.push(readU16(view, valOff + k * 2, le));
        }
      } else if (type === 4 || type === 9) {
        if (cnt === 1) value = readU32(view, valOff, le);
        else {
          value = [];
          for (let k = 0; k < Math.min(cnt, 16); k++) value.push(readU32(view, valOff + k * 4, le));
        }
      } else if (type === 5 || type === 10) {
        if (cnt === 1) value = readRational(view, valOff, le);
        else {
          value = [];
          for (let k = 0; k < Math.min(cnt, 12); k++) value.push(readRational(view, valOff + k * 8, le));
        }
      } else {
        value = rawU32;
      }
      entries[tag] = { tag, type, count: cnt, valOff, value, rawU32 };
    }

    const nextOffPos = absOff + 2 + count * 12;
    const nextIfd = nextOffPos + 4 <= view.byteLength ? readU32(view, nextOffPos, le) : 0;
    return { entries, nextIfd };
  }

  function firstScalar(entry) {
    if (!entry) return 0;
    const v = entry.value;
    if (Array.isArray(v)) return typeof v[0] === 'number' ? v[0] : 0;
    return typeof v === 'number' ? v : 0;
  }

  function formatExifDate(rawStr) {
    if (!rawStr || typeof rawStr !== 'string') return '';
    const m = rawStr.match(/(\d{4})[:\-/.](\d{2})[:\-/.](\d{2})/);
    if (!m) return '';
    return `${m[1]}.${m[2]}.${m[3]}`;
  }

  function defaultExifObject() {
    return {
      make: '',
      model: '',
      orientation: 1,
      iso: 0,
      exposureTime: 0,
      fNumber: 0,
      focalLength: 0,
      focalLength35mm: 0,
      lensMake: '',
      lensModel: '',
      lensSpec: null,
      dateTimeOriginal: '',
      dateFormatted: ''
    };
  }

  function formatLensSpecFallback(spec) {
    if (!Array.isArray(spec) || spec.length < 4) return '';
    const fMin = spec[0];
    const fMax = spec[1];
    const aMin = spec[2];
    const aMax = spec[3];
    if (!(fMin > 0)) return '';
    const focalStr = (fMax > fMin + 0.5)
      ? `${Math.round(fMin)}-${Math.round(fMax)}mm`
      : `${Math.round(fMin)}mm`;
    if (aMin > 0) {
      const aMinStr = Number(aMin.toFixed(1));
      if (aMax > aMin + 0.05) {
        return `${focalStr} f/${aMinStr}-${Number(aMax.toFixed(1))}`;
      }
      return `${focalStr} f/${aMinStr}`;
    }
    return focalStr;
  }

  function parseTiffStructure(view, bytes, tiffBase) {
    if (tiffBase + 8 > view.byteLength) return null;
    const b0 = bytes[tiffBase];
    const b1 = bytes[tiffBase + 1];
    let le;
    if (b0 === 0x49 && b1 === 0x49) le = true;
    else if (b0 === 0x4D && b1 === 0x4D) le = false;
    else return null;

    const magic = readU16(view, tiffBase + 2, le);
    if (magic !== 42 && magic !== 0x4F52) return null;

    const firstIfdRel = readU32(view, tiffBase + 4, le);
    const ifd0 = readIFD(view, bytes, tiffBase, firstIfdRel, le);
    const allIfds = [ifd0.entries];

    if (ifd0.nextIfd > 0) {
      const ifd1 = readIFD(view, bytes, tiffBase, ifd0.nextIfd, le);
      allIfds.push(ifd1.entries);
    }

    // Walk SubIFDs (0x014A)
    const subTag = ifd0.entries[0x014A];
    if (subTag) {
      const offsets = Array.isArray(subTag.value) ? subTag.value : [subTag.value];
      for (let i = 0; i < offsets.length; i++) {
        if (offsets[i] > 0) {
          const sub = readIFD(view, bytes, tiffBase, offsets[i], le);
          allIfds.push(sub.entries);
        }
      }
    }

    // Walk ExifIFD (0x8769)
    let exifEntries = {};
    const exifTag = ifd0.entries[0x8769];
    if (exifTag && typeof exifTag.value === 'number' && exifTag.value > 0) {
      exifEntries = readIFD(view, bytes, tiffBase, exifTag.value, le).entries;
    }

    const e0 = ifd0.entries;
    const ex = exifEntries;
    const lensSpecRaw = (ex[0xA432] && Array.isArray(ex[0xA432].value)) ? ex[0xA432].value : null;
    let lensModel = (ex[0xA434] && typeof ex[0xA434].value === 'string') ? ex[0xA434].value : '';
    if (!lensModel || /^-+$/.test(lensModel)) {
      lensModel = formatLensSpecFallback(lensSpecRaw);
    }
    const dateRaw =
      (ex[0x9003] && typeof ex[0x9003].value === 'string' && ex[0x9003].value) ||
      (ex[0x9004] && typeof ex[0x9004].value === 'string' && ex[0x9004].value) ||
      (e0[0x0132] && typeof e0[0x0132].value === 'string' && e0[0x0132].value) ||
      '';

    const exif = {
      make: (e0[0x010F] && typeof e0[0x010F].value === 'string') ? e0[0x010F].value : '',
      model: (e0[0x0110] && typeof e0[0x0110].value === 'string') ? e0[0x0110].value : '',
      orientation: (e0[0x0112] && typeof e0[0x0112].value === 'number') ? e0[0x0112].value : 1,
      iso: firstScalar(ex[0x8827]) || firstScalar(ex[0x8833]) || 0,
      exposureTime: firstScalar(ex[0x829A]) || firstScalar(e0[0x829A]) || 0,
      fNumber: firstScalar(ex[0x829D]) || firstScalar(e0[0x829D]) || 0,
      focalLength: firstScalar(ex[0x920A]) || firstScalar(e0[0x920A]) || 0,
      focalLength35mm: firstScalar(ex[0xA405]) || 0,
      lensMake: (ex[0xA433] && typeof ex[0xA433].value === 'string') ? ex[0xA433].value : '',
      lensModel,
      lensSpec: lensSpecRaw,
      dateTimeOriginal: dateRaw,
      dateFormatted: formatExifDate(dateRaw)
    };

    return { le, tiffBase, ifds: allIfds, exifEntries, exif };
  }

  function parseJpegExif(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    const def = defaultExifObject();
    if (bytes.length < 16 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) return def;

    let pos = 2;
    while (pos + 4 < bytes.length && pos < 262144) {
      if (bytes[pos] !== 0xFF) break;
      const marker = bytes[pos + 1];
      if (marker === 0xDA || marker === 0xD9) break;
      const segLen = view.getUint16(pos + 2, false);
      if (segLen < 2) break;
      if (marker === 0xE1 && segLen > 10 &&
          bytes[pos + 4] === 0x45 && bytes[pos + 5] === 0x78 &&
          bytes[pos + 6] === 0x69 && bytes[pos + 7] === 0x66) {
        const parsed = parseTiffStructure(view, bytes, pos + 10);
        return parsed ? parsed.exif : def;
      }
      pos += 2 + segLen;
    }
    return def;
  }

  // ---------- Sony SR2SubIFD Decryption (dcraw compatible) ----------

  function sonyDecrypt(u32Words, key) {
    const pad = new Uint32Array(128);
    let k = key >>> 0;
    for (let i = 0; i < 4; i++) {
      k = (Math.imul(k, 48828125) + 1) >>> 0;
      pad[i] = k;
    }
    pad[3] = ((pad[3] << 1) | ((pad[0] ^ pad[2]) >>> 31)) >>> 0;
    for (let i = 4; i < 127; i++) {
      pad[i] = (((pad[i - 4] ^ pad[i - 2]) << 1) | ((pad[i - 3] ^ pad[i - 1]) >>> 31)) >>> 0;
    }
    for (let i = 0; i < 127; i++) {
      const v = pad[i];
      // htonl swap for little-endian host
      pad[i] = (((v & 0xFF) << 24) | ((v & 0xFF00) << 8) | ((v >>> 8) & 0xFF00) | ((v >>> 24) & 0xFF)) >>> 0;
    }
    let p = 127;
    for (let i = 0; i < u32Words.length; i++) {
      pad[p & 127] = (pad[(p + 1) & 127] ^ pad[(p + 65) & 127]) >>> 0;
      u32Words[i] = (u32Words[i] ^ pad[p & 127]) >>> 0;
      p++;
    }
  }

  function parseCfaPattern(bytes, entry) {
    if (!entry || entry.valOff < 0 || entry.valOff + 4 > bytes.length) return 'RGGB';
    const c0 = bytes[entry.valOff];
    const c1 = bytes[entry.valOff + 1];
    const c2 = bytes[entry.valOff + 2];
    const c3 = bytes[entry.valOff + 3];
    if (c0 === 0 && c1 === 1 && c2 === 1 && c3 === 2) return 'RGGB';
    if (c0 === 1 && c1 === 0 && c2 === 2 && c3 === 1) return 'GRBG';
    if (c0 === 1 && c1 === 2 && c2 === 0 && c3 === 1) return 'GBRG';
    if (c0 === 2 && c1 === 1 && c2 === 1 && c3 === 0) return 'BGGR';
    return 'RGGB';
  }

  function extractSonyMetadata(view, bytes, parsed, rawIfd) {
    const le = parsed.le;
    const ifd0 = parsed.ifds[0] || {};
    const cfaPattern = parseCfaPattern(bytes, (rawIfd && rawIfd[0x828E]) || ifd0[0x828E]);

    let wbLevels = null;
    let blackLevel = null;
    let toneCurve = null;
    let whiteLevel = null;

    // 1. Check unencrypted tags directly inside rawIfd & ifd0 (Sony A7R III stores 0x7010 / 0x7310 / 0x7313 in SubIFD)
    const directIfds = [rawIfd, ifd0];
    for (let i = 0; i < directIfds.length; i++) {
      const ifd = directIfds[i];
      if (!ifd) continue;
      if (!toneCurve && ifd[0x7010] && Array.isArray(ifd[0x7010].value) && ifd[0x7010].value.length >= 4) {
        toneCurve = ifd[0x7010].value.slice(0, 4);
      }
      if (!blackLevel && ifd[0x7310] && Array.isArray(ifd[0x7310].value) && ifd[0x7310].value.length >= 4) {
        blackLevel = ifd[0x7310].value.slice(0, 4);
      }
      if (!blackLevel && ifd[0xC61A]) {
        const blVal = ifd[0xC61A].value;
        const b0 = Array.isArray(blVal) ? blVal[0] : blVal;
        if (b0 > 0) blackLevel = [b0, b0, b0, b0];
      }
      if (!whiteLevel && ifd[0xC61D]) {
        const wlVal = ifd[0xC61D].value;
        const w0 = Array.isArray(wlVal) ? wlVal[0] : wlVal;
        if (w0 > 1024) whiteLevel = w0;
      }
      if (!wbLevels && ifd[0x7313] && Array.isArray(ifd[0x7313].value) && ifd[0x7313].value.length >= 4) {
        const w = ifd[0x7313].value;
        if (w[0] > 64 && w[1] > 64 && w[2] > 64 && w[3] > 64) {
          wbLevels = [w[0], w[1], w[2], w[3]];
        }
      }
    }

    // 2. Follow DNGPrivateData / SR2Private (0xC634) from ifd0 and rawIfd
    let sr2PrivateEntries = null;
    for (let i = 0; i < directIfds.length && !sr2PrivateEntries; i++) {
      const ifd = directIfds[i];
      const dngPriv = ifd && ifd[0xC634];
      if (!dngPriv) continue;
      if ((dngPriv.count === 4 || dngPriv.type === 4) && dngPriv.rawU32 > 0) {
        const cand = readIFD(view, bytes, parsed.tiffBase, dngPriv.rawU32, le).entries;
        if (cand && (cand[0x7200] || cand[0x7313] || cand[0x7010])) {
          sr2PrivateEntries = cand;
        }
      } else if (dngPriv.count >= 14 && dngPriv.valOff > parsed.tiffBase) {
        const cand = readIFD(view, bytes, parsed.tiffBase, dngPriv.valOff - parsed.tiffBase, le).entries;
        if (cand && (cand[0x7200] || cand[0x7313] || cand[0x7010])) {
          sr2PrivateEntries = cand;
        }
      }
    }

    // 3. Locate and decrypt encrypted SR2SubIFD (0x7200, 0x7201, 0x7221)
    const searchIfds = [sr2PrivateEntries, ifd0, rawIfd, parsed.exifEntries];
    for (let s = 0; s < searchIfds.length; s++) {
      const srcIfd = searchIfds[s];
      if (!srcIfd) continue;
      const offTag = srcIfd[0x7200];
      const lenTag = srcIfd[0x7201];
      const keyTag = srcIfd[0x7221];
      if (!offTag || !lenTag || !keyTag) continue;

      const sr2Off = parsed.tiffBase + offTag.value;
      const sr2Len = Math.min(lenTag.value, 65536);
      const key = keyTag.value >>> 0;
      if (sr2Off <= 0 || sr2Len < 16 || sr2Off + sr2Len > bytes.length) continue;

      const wordCount = sr2Len >>> 2;
      const decWords = new Uint32Array(wordCount);
      for (let i = 0; i < wordCount; i++) {
        decWords[i] = view.getUint32(sr2Off + i * 4, true);
      }

      sonyDecrypt(decWords, key);

      const decBytes = new Uint8Array(decWords.buffer);
      const decView = new DataView(decWords.buffer);
      const cnt = decView.getUint16(0, le);
      if (cnt < 1 || cnt > 200 || 2 + cnt * 12 > decBytes.length) continue;

      for (let i = 0; i < cnt; i++) {
        const eOff = 2 + i * 12;
        const tag = decView.getUint16(eOff, le);
        const tType = decView.getUint16(eOff + 2, le);
        const tCnt = decView.getUint32(eOff + 4, le);
        const ptr = decView.getUint32(eOff + 8, le);
        const elemSize = TYPE_SIZES[tType] || 2;
        const byteCount = tCnt * elemSize;
        let rel = byteCount <= 4 ? (eOff + 8) : (ptr - offTag.value);
        if ((rel < 0 || rel + Math.min(byteCount, 8) > decBytes.length) && ptr >= 0 && ptr + Math.min(byteCount, 8) <= decBytes.length) {
          rel = ptr;
        }
        if (rel < 0 || rel >= decBytes.length) continue;

        if (tag === 0x7313 && tCnt >= 4 && rel + 8 <= decBytes.length && !wbLevels) {
          const w0 = decView.getInt16(rel, le);
          const w1 = decView.getInt16(rel + 2, le);
          const w2 = decView.getInt16(rel + 4, le);
          const w3 = decView.getInt16(rel + 6, le);
          if (w0 > 64 && w1 > 64 && w2 > 64 && w3 > 64) {
            wbLevels = [w0, w1, w2, w3];
          }
        } else if (tag === 0x7310 && tCnt >= 4 && rel + 8 <= decBytes.length && !blackLevel) {
          blackLevel = [
            decView.getUint16(rel, le),
            decView.getUint16(rel + 2, le),
            decView.getUint16(rel + 4, le),
            decView.getUint16(rel + 6, le)
          ];
        } else if (tag === 0x7010 && tCnt >= 4 && rel + 8 <= decBytes.length && !toneCurve) {
          toneCurve = [
            decView.getUint16(rel, le),
            decView.getUint16(rel + 2, le),
            decView.getUint16(rel + 4, le),
            decView.getUint16(rel + 6, le)
          ];
        } else if (tag === 0x787F && tCnt >= 1 && rel + 2 <= decBytes.length && !whiteLevel) {
          const wl = decView.getUint16(rel, le);
          if (wl > 1024) whiteLevel = wl;
        }
      }
      if (wbLevels || toneCurve || blackLevel) break;
    }

    // Strict minimum-green WB normalization (zero green or magenta cast)
    let wbGains = null;
    if (wbLevels) {
      const gMin = Math.min(wbLevels[1], wbLevels[2]);
      if (gMin > 0) {
        const gR = wbLevels[0] / gMin;
        const gB = wbLevels[3] / gMin;
        const minGain = Math.min(gR, 1.0, gB);
        if (minGain > 0) {
          const nR = gR / minGain;
          const nG = 1.0 / minGain;
          const nB = gB / minGain;
          if (nR >= 1.0 && nR <= 4.5 && nG >= 1.0 && nG <= 2.5 && nB >= 0.85 && nB <= 4.5) {
            wbGains = [nR, nG, nB];
          }
        }
      }
    } else if (ifd0[0xC628] && Array.isArray(ifd0[0xC628].value)) {
      const asn = ifd0[0xC628].value;
      if (asn[0] > 0 && asn[1] > 0 && asn[2] > 0) {
        const gR = asn[1] / asn[0];
        const gB = asn[1] / asn[2];
        const minGain = Math.min(gR, 1.0, gB);
        if (minGain > 0) {
          const nR = gR / minGain;
          const nG = 1.0 / minGain;
          const nB = gB / minGain;
          if (nR >= 1.0 && nR <= 4.5 && nG >= 1.0 && nG <= 2.5 && nB >= 0.85 && nB <= 4.5) {
            wbGains = [nR, nG, nB];
          }
        }
      }
    }

    return { cfaPattern, wbGains, blackLevel, toneCurve, whiteLevel };
  }

  // ---------- Sony ARW 2.3 Lossy Compressed & 14-Bit Linear Bayer Decoding ----------

  function buildSonyArw2Curve(curveKnots) {
    // dcraw / LibRaw exact ARW2 4096-entry curve (knots from 0x7010 are shifted >> 2 & 0xfff)
    let sc = [0, 1280, 1792, 2304, 2816, 4095];
    if (curveKnots && curveKnots.length >= 4) {
      const k0 = (curveKnots[0] >> 2) & 0xfff;
      const k1 = (curveKnots[1] >> 2) & 0xfff;
      const k2 = (curveKnots[2] >> 2) & 0xfff;
      const k3 = (curveKnots[3] >> 2) & 0xfff;
      if (k0 > 0 && k0 < k1 && k1 < k2 && k2 < k3 && k3 < 4095) {
        sc = [0, k0, k1, k2, k3, 4095];
      }
    }
    const lut = new Uint16Array(4096);
    lut[0] = 0;
    for (let seg = 0; seg < 5; seg++) {
      const step = 1 << seg;
      const start = sc[seg];
      const end = sc[seg + 1];
      for (let j = start + 1; j <= end; j++) {
        const v = lut[j - 1] + step;
        lut[j] = v > 65535 ? 65535 : v;
      }
    }
    return lut;
  }

  function decodeArw2Compressed(bytes, dataOffset, rawW, rawH, curveKnots) {
    const curve = buildSonyArw2Curve(curveKnots);
    const raw = new Uint16Array(rawW * rawH);
    const pix = new Int32Array(16);
    let pos = dataOffset;

    for (let row = 0; row < rawH; row++) {
      const rowBase = row * rawW;
      for (let col = 0; col < rawW; col += 32) {
        for (let parity = 0; parity < 2; parity++) {
          if (pos + 16 > bytes.length) {
            raw.curveMax = curve[4094];
            return raw;
          }
          // 128-bit little-endian bitstream across bytes[pos..pos+15]
          const w0 =
            (bytes[pos]) |
            (bytes[pos + 1] << 8) |
            (bytes[pos + 2] << 16) |
            (bytes[pos + 3] << 24);
          const max = w0 & 0x7ff;
          const min = (w0 >>> 11) & 0x7ff;
          const imax = (w0 >>> 22) & 0x0f;
          const imin = (w0 >>> 26) & 0x0f;
          let sh = 0;
          const diff = max - min;
          while (sh < 4 && (0x80 << sh) <= diff) sh++;

          let bitPos = 30;
          for (let i = 0; i < 16; i++) {
            if (i === imax) {
              pix[i] = max;
            } else if (i === imin) {
              pix[i] = min;
            } else {
              const bOff = pos + (bitPos >> 3);
              const word = bytes[bOff] | (bytes[bOff + 1] << 8);
              const d = (word >>> (bitPos & 7)) & 0x7f;
              bitPos += 7;
              let v = (d << sh) + min;
              if (v > 2047) v = 2047;
              pix[i] = v;
            }
          }
          pos += 16;

          for (let i = 0; i < 16; i++) {
            const cIdx = col + i * 2 + parity;
            if (cIdx < rawW) {
              raw[rowBase + cIdx] = curve[pix[i] << 1];
            }
          }
        }
      }
    }
    raw.curveMax = curve[4094];
    return raw;
  }

  // Shared Sony ILCE-7RM3 (A7R III) CamRGB -> Linear sRGB row-normalized 3x3 matrix
  const A7R3_M00 =  1.7366, A7R3_M01 = -0.5512, A7R3_M02 = -0.1854;
  const A7R3_M10 = -0.1571, A7R3_M11 =  1.5166, A7R3_M12 = -0.3595;
  const A7R3_M20 =  0.0264, A7R3_M21 = -0.3732, A7R3_M22 =  1.3468;

  function buildSrgbLut() {
    const srgbLut = new Uint8Array(4097);
    for (let i = 0; i <= 4096; i++) {
      let x = i / 4096.0;
      if (x > 0.84) {
        const t = (x - 0.84) / 0.16;
        x = 0.84 + 0.16 * ((t * 1.25) / (1.0 + 0.25 * t));
      }
      const s = x <= 0.0031308 ? (12.92 * x) : (1.055 * Math.pow(x, 1.0 / 2.4) - 0.055);
      srgbLut[i] = Math.max(0, Math.min(255, Math.round(s * 255.0)));
    }
    return srgbLut;
  }

  function getCfaOffsets(cfa, rawW) {
    // 2x2 Bayer cell offsets + parity (row, col) of Red and Blue photosites
    if (cfa === 'GRBG') {
      return { oR: 1, oG1: 0, oG2: rawW + 1, oB: rawW, rRow: 0, rCol: 1, bRow: 1, bCol: 0 };
    }
    if (cfa === 'GBRG') {
      return { oR: rawW, oG1: 0, oG2: rawW + 1, oB: 1, rRow: 1, rCol: 0, bRow: 0, bCol: 1 };
    }
    if (cfa === 'BGGR') {
      return { oR: rawW + 1, oG1: 1, oG2: rawW, oB: 0, rRow: 1, rCol: 1, bRow: 0, bCol: 0 };
    }
    // Default RGGB
    return { oR: 0, oG1: 1, oG2: rawW, oB: rawW + 1, rRow: 0, rCol: 0, bRow: 1, bCol: 1 };
  }

  /**
   * Calibrates black level, saturation ceiling, WB gains and night-safe exposure gain.
   */
  function calibrateRawFrame(raw, rawW, rawH, cfa, blackLevel, wbGains, options) {
    const opts = options || {};
    const isArw2 = !!opts.isArw2;
    const halfW = rawW >> 1;
    const halfH = rawH >> 1;
    const cfaOff = getCfaOffsets(cfa, rawW);
    const { oR, oG1, oG2, oB } = cfaOff;

    // Pass 1: Black floor & sensor ceiling histogram
    let rawHist = new Uint32Array(1024);
    let rawSamples = 0;
    let maxObs = 0;
    for (let y = 0; y < halfH; y += 4) {
      const baseRow = (y * 2) * rawW;
      for (let x = 0; x < halfW; x += 4) {
        const base = baseRow + x * 2;
        const p0 = raw[base + oR];
        const p1 = raw[base + oG1];
        const p2 = raw[base + oG2];
        const p3 = raw[base + oB];
        rawHist[Math.min(1023, p0 >> 6)]++;
        rawHist[Math.min(1023, p1 >> 6)]++;
        rawHist[Math.min(1023, p2 >> 6)]++;
        rawHist[Math.min(1023, p3 >> 6)]++;
        if (p0 > maxObs) maxObs = p0;
        if (p1 > maxObs) maxObs = p1;
        if (p2 > maxObs) maxObs = p2;
        if (p3 > maxObs) maxObs = p3;
        rawSamples += 4;
      }
    }

    let acc002 = 0;
    let p002 = 0;
    const p002Target = rawSamples * 0.002;
    for (let b = 0; b < 1024; b++) {
      acc002 += rawHist[b];
      if (acc002 >= p002Target) {
        p002 = b * 64;
        break;
      }
    }
    const nearMaxStart = Math.max(0, Math.min(1023, (maxObs - 128) >> 6));
    let nearMaxCnt = 0;
    for (let b = nearMaxStart; b < 1024; b++) nearMaxCnt += rawHist[b];
    const clipFrac = nearMaxCnt / Math.max(1, rawSamples);
    rawHist = null;

    const blTag = blackLevel || 512;
    const curveMax = raw.curveMax || 16383;
    let bl = blTag;
    if (isArw2 && curveMax >= 32000 && p002 >= blTag * 3.4) {
      bl = blTag * 4;
    } else if (p002 >= blTag * 0.80) {
      bl = blTag;
    } else if (p002 >= blTag * 0.20) {
      bl = Math.round(blTag * 0.25);
    } else {
      bl = Math.floor(p002 * 0.95);
    }
    if (p002 < bl) {
      bl = Math.floor(p002 * 0.98);
    }

    let wl = opts.whiteLevel || (isArw2 ? curveMax : 16383);
    if (clipFrac >= 0.0015 && maxObs > bl + 1024) {
      wl = Math.min(wl, maxObs);
    }
    wl = Math.max(bl + 1024, wl);
    const invRange = 1.0 / (wl - bl);

    // Pass 2: Camera WB gains or unclipped gray-world WB
    let gR = (wbGains && wbGains[0] >= 1.0 && wbGains[0] <= 4.5) ? wbGains[0] : 0.0;
    let gG = (wbGains && wbGains[1] >= 1.0 && wbGains[1] <= 2.5) ? wbGains[1] : 1.0;
    let gB = (wbGains && wbGains[2] >= 0.85 && wbGains[2] <= 4.5) ? wbGains[2] : 0.0;

    if (gR <= 0.0 || gB <= 0.0) {
      let sR = 0.0, sG = 0.0, sB = 0.0, cnt = 0;
      for (let y = 0; y < halfH; y += 4) {
        const baseRow = (y * 2) * rawW;
        for (let x = 0; x < halfW; x += 4) {
          const base = baseRow + x * 2;
          const rN = (raw[base + oR] - bl) * invRange;
          const gN = ((raw[base + oG1] + raw[base + oG2]) * 0.5 - bl) * invRange;
          const bN = (raw[base + oB] - bl) * invRange;
          if (rN > 0.025 && rN < 0.72 && gN > 0.025 && gN < 0.72 && bN > 0.025 && bN < 0.72) {
            sR += rN;
            sG += gN;
            sB += bN;
            cnt++;
          }
        }
      }
      if (cnt > 25 && sR > 0.0 && sB > 0.0) {
        const gwR = sG / sR;
        const gwB = sG / sB;
        const rawGR = Math.max(1.40, Math.min(3.35, gwR * 0.80 + 2.38 * 0.20));
        const rawGB = Math.max(1.05, Math.min(2.70, gwB * 0.80 + 1.56 * 0.20));
        const minGain = Math.min(rawGR, 1.0, rawGB);
        gR = rawGR / minGain;
        gG = 1.0 / minGain;
        gB = rawGB / minGain;
      } else {
        gR = 2.38;
        gG = 1.0;
        gB = 1.56;
      }
    }

    // Pass 3: Highlight-aware night-safe exposure anchor (tracks green p50 + RGB max p99)
    let linHist = new Uint32Array(256);
    let maxWbHist = new Uint32Array(256);
    let linCnt = 0;
    for (let y = 0; y < halfH; y += 4) {
      const baseRow = (y * 2) * rawW;
      for (let x = 0; x < halfW; x += 4) {
        const base = baseRow + x * 2;
        const rN = Math.max(0.0, (raw[base + oR] - bl) * invRange) * gR;
        const gN = Math.max(0.0, ((raw[base + oG1] + raw[base + oG2]) * 0.5 - bl) * invRange) * gG;
        const bN = Math.max(0.0, (raw[base + oB] - bl) * invRange) * gB;
        const peak = rN > gN ? (rN > bN ? rN : bN) : (gN > bN ? gN : bN);
        linHist[Math.min(255, (Math.min(1.0, gN) * 255.0 + 0.5) | 0)]++;
        maxWbHist[Math.min(255, (Math.min(1.5, peak) / 1.5 * 255.0 + 0.5) | 0)]++;
        linCnt++;
      }
    }

    function histPercentile(hist, q, scale) {
      const target = linCnt * q;
      let acc = 0;
      for (let b = 0; b < 256; b++) {
        acc += hist[b];
        if (acc >= target) return (b / 255.0) * scale;
      }
      return scale;
    }

    const linP50 = histPercentile(linHist, 0.50, 1.0);
    const linP99Max = histPercentile(maxWbHist, 0.99, 1.5);
    linHist = null;
    maxWbHist = null;

    let expGain = 1.0;
    if (linP50 > 0.006 && linP50 < 0.11) {
      const rawLift = Math.max(1.0, 0.14 / linP50);
      const hiGuard = 0.88 / Math.max(0.15, linP99Max);
      expGain = Math.min(2.2, Math.max(1.0, Math.min(rawLift, hiGuard)));
      if (linP50 < 0.06 && linP99Max > 0.45) {
        expGain = Math.min(expGain, 1.25);
      }
    }

    return {
      cfaOff,
      bl,
      invRange,
      rGain: gR * expGain,
      gGain: gG * expGain,
      bGain: gB * expGain
    };
  }

  /**
   * Develops a single linear normalized RGB sample into sRGB [0..255] using
   * hue-preserving highlight roll-off (protects saturated night LEDs & signs).
   */
  function writeDevelopedPixel(rgba, outIdx, rawR, rawG, rawB, rGain, gGain, bGain, srgbLut) {
    let vr = rawR * rGain;
    let vg = rawG * gGain;
    let vb = rawB * bGain;

    // Only neutralize truly multi-channel clipped sensor photosites (2+ clipped channels),
    // leaving saturated single-channel night LEDs/neon intact.
    const secondMaxRaw = rawR > rawG
      ? (rawG > rawB ? rawG : (rawR > rawB ? rawB : rawR))
      : (rawR > rawB ? rawR : (rawG > rawB ? rawB : rawG));

    if (secondMaxRaw > 0.90) {
      let tClip = (secondMaxRaw - 0.90) / 0.10;
      if (tClip > 1.0) tClip = 1.0;
      const wClip = tClip * tClip * (3.0 - 2.0 * tClip) * 0.85;
      const avgWB = (vr + vg + vb) * 0.3333333;
      let neutHi = vg > avgWB ? vg : avgWB;
      if (neutHi > 1.0) neutHi = 1.0;
      vr += (neutHi - vr) * wClip;
      vg += (neutHi - vg) * wClip;
      vb += (neutHi - vb) * wClip;
    }

    // Hue-preserving highlight shoulder for bright highlights & vivid LEDs
    const wbMax = vr > vg ? (vr > vb ? vr : vb) : (vg > vb ? vg : vb);
    if (wbMax > 0.82) {
      const over = wbMax - 0.82;
      const compressedMax = 0.82 + 0.18 * (over / (0.34 + over));
      const scale = compressedMax / wbMax;
      vr *= scale;
      vg *= scale;
      vb *= scale;

      // Subtle incandescent core softening only for extreme >1.75 EV peaks
      if (wbMax > 1.75) {
        let tInc = (wbMax - 1.75) / 1.25;
        if (tInc > 1.0) tInc = 1.0;
        const wInc = tInc * 0.14;
        const lumHi = 0.2126 * vr + 0.7152 * vg + 0.0722 * vb;
        vr += (lumHi - vr) * wInc;
        vg += (lumHi - vg) * wInc;
        vb += (lumHi - vb) * wInc;
      }
    }

    if (vr < 0.0) vr = 0.0; else if (vr > 1.0) vr = 1.0;
    if (vg < 0.0) vg = 0.0; else if (vg > 1.0) vg = 1.0;
    if (vb < 0.0) vb = 0.0; else if (vb > 1.0) vb = 1.0;

    let sr = A7R3_M00 * vr + A7R3_M01 * vg + A7R3_M02 * vb;
    let sg = A7R3_M10 * vr + A7R3_M11 * vg + A7R3_M12 * vb;
    let sb = A7R3_M20 * vr + A7R3_M21 * vg + A7R3_M22 * vb;

    if (sr < 0.0) sr = 0.0; else if (sr > 1.0) sr = 1.0;
    if (sg < 0.0) sg = 0.0; else if (sg > 1.0) sg = 1.0;
    if (sb < 0.0) sb = 0.0; else if (sb > 1.0) sb = 1.0;

    rgba[outIdx]     = srgbLut[(sr * 4096 + 0.5) | 0];
    rgba[outIdx + 1] = srgbLut[(sg * 4096 + 0.5) | 0];
    rgba[outIdx + 2] = srgbLut[(sb * 4096 + 0.5) | 0];
    rgba[outIdx + 3] = 255;
    return sg;
  }

  function demosaicSuperpixel14Bit(raw, rawW, rawH, blackLevel, wbGains, options) {
    const cfa = (options && options.cfaPattern) || 'RGGB';
    const cal = calibrateRawFrame(raw, rawW, rawH, cfa, blackLevel, wbGains, options);
    const { oR, oG1, oG2, oB } = cal.cfaOff;
    const { bl, invRange, rGain, gGain, bGain } = cal;

    const outW = rawW >> 1;
    const outH = rawH >> 1;
    const rgba = new Uint8ClampedArray(outW * outH * 4);
    let srgbLut = buildSrgbLut();

    let varAcc = 0.0;
    let meanAcc = 0.0;

    for (let y = 0; y < outH; y++) {
      const baseRow = (y * 2) * rawW;
      const outRow = y * outW * 4;
      for (let x = 0; x < outW; x++) {
        const base = baseRow + x * 2;
        const rawR = Math.max(0.0, (raw[base + oR] - bl) * invRange);
        const rawG = Math.max(0.0, ((raw[base + oG1] + raw[base + oG2]) * 0.5 - bl) * invRange);
        const rawB = Math.max(0.0, (raw[base + oB] - bl) * invRange);

        const sg = writeDevelopedPixel(rgba, outRow + x * 4, rawR, rawG, rawB, rGain, gGain, bGain, srgbLut);
        if ((x & 15) === 0 && (y & 15) === 0) {
          meanAcc += sg;
          varAcc += sg * sg;
        }
      }
    }

    const samples = ((outW + 15) >> 4) * ((outH + 15) >> 4);
    const mean = meanAcc / Math.max(1, samples);
    const variance = (varAcc / Math.max(1, samples)) - mean * mean;
    srgbLut = null;
    return { rgba, width: outW, height: outH, valid: variance > 0.0004 };
  }

  /**
   * Full-Resolution 42.4 MP Malvar-He-Cutler 5x5 Directional Bayer Demosaicing.
   * Processes in 512-row strips directly onto an HTMLCanvasElement (~16 MB temp RAM).
   */
  function demosaicFullResMalvar14Bit(raw, rawW, rawH, blackLevel, wbGains, options) {
    const cfa = (options && options.cfaPattern) || 'RGGB';
    const cal = calibrateRawFrame(raw, rawW, rawH, cfa, blackLevel, wbGains, options);
    const { rRow, rCol, bRow } = cal.cfaOff;
    const { bl, invRange, rGain, gGain, bGain } = cal;

    const canvas = document.createElement('canvas');
    canvas.width = rawW;
    canvas.height = rawH;
    const ctx = canvas.getContext('2d', { alpha: false });
    let srgbLut = buildSrgbLut();

    const STRIP_H = 512;
    const w2 = rawW * 2;
    let stripData = ctx.createImageData(rawW, Math.min(STRIP_H, rawH));

    function normAt(yy, xx) {
      const cy = yy < 0 ? 0 : (yy >= rawH ? rawH - 1 : yy);
      const cx = xx < 0 ? 0 : (xx >= rawW ? rawW - 1 : xx);
      const v = (raw[cy * rawW + cx] - bl) * invRange;
      return v > 0.0 ? v : 0.0;
    }

    let varAcc = 0.0;
    let meanAcc = 0.0;
    let varSamples = 0;

    for (let y0 = 0; y0 < rawH; y0 += STRIP_H) {
      const sh = Math.min(STRIP_H, rawH - y0);
      if (stripData.height !== sh) {
        stripData = ctx.createImageData(rawW, sh);
      }
      const rgba = stripData.data;

      for (let ly = 0; ly < sh; ly++) {
        const y = y0 + ly;
        const rowOff = y * rawW;
        const outRow = ly * rawW * 4;
        const py = y & 1;
        const isInteriorY = y >= 2 && y < rawH - 2;

        for (let x = 0; x < rawW; x++) {
          const px = x & 1;
          let rawR = 0.0, rawG = 0.0, rawB = 0.0;

          if (isInteriorY && x >= 2 && x < rawW - 2) {
            const idx = rowOff + x;
            const c = Math.max(0.0, (raw[idx] - bl) * invRange);
            const l1 = Math.max(0.0, (raw[idx - 1] - bl) * invRange);
            const r1 = Math.max(0.0, (raw[idx + 1] - bl) * invRange);
            const u1 = Math.max(0.0, (raw[idx - rawW] - bl) * invRange);
            const d1 = Math.max(0.0, (raw[idx + rawW] - bl) * invRange);
            const l2 = Math.max(0.0, (raw[idx - 2] - bl) * invRange);
            const r2 = Math.max(0.0, (raw[idx + 2] - bl) * invRange);
            const u2 = Math.max(0.0, (raw[idx - w2] - bl) * invRange);
            const d2 = Math.max(0.0, (raw[idx + w2] - bl) * invRange);
            const ul = Math.max(0.0, (raw[idx - rawW - 1] - bl) * invRange);
            const ur = Math.max(0.0, (raw[idx - rawW + 1] - bl) * invRange);
            const dl = Math.max(0.0, (raw[idx + rawW - 1] - bl) * invRange);
            const dr = Math.max(0.0, (raw[idx + rawW + 1] - bl) * invRange);

            const isR = (py === rRow && px === rCol);
            const isB = (py === bRow && px !== rCol && !(py === rRow && px === rCol));

            if (isR) {
              rawR = c;
              rawG = (4.0 * c + 2.0 * (l1 + r1 + u1 + d1) - (l2 + r2 + u2 + d2)) * 0.125;
              rawB = (6.0 * c + 2.0 * (ul + ur + dl + dr) - 1.5 * (l2 + r2 + u2 + d2)) * 0.125;
            } else if (isB) {
              rawB = c;
              rawG = (4.0 * c + 2.0 * (l1 + r1 + u1 + d1) - (l2 + r2 + u2 + d2)) * 0.125;
              rawR = (6.0 * c + 2.0 * (ul + ur + dl + dr) - 1.5 * (l2 + r2 + u2 + d2)) * 0.125;
            } else {
              rawG = c;
              const diagSum = ul + ur + dl + dr;
              const inHorizR = (py === rRow);
              const hInterp = (5.0 * c + 4.0 * (l1 + r1) - (l2 + r2 + diagSum) + 0.5 * (u2 + d2)) * 0.125;
              const vInterp = (5.0 * c + 4.0 * (u1 + d1) - (u2 + d2 + diagSum) + 0.5 * (l2 + r2)) * 0.125;
              if (inHorizR) {
                rawR = hInterp;
                rawB = vInterp;
              } else {
                rawR = vInterp;
                rawB = hInterp;
              }
            }
          } else {
            // Border 2px clamped bilinear fallback
            const isR = (py === rRow && px === rCol);
            const isB = (py === bRow && px !== rCol && !(py === rRow && px === rCol));
            const c = normAt(y, x);
            if (isR) {
              rawR = c;
              rawG = 0.25 * (normAt(y, x - 1) + normAt(y, x + 1) + normAt(y - 1, x) + normAt(y + 1, x));
              rawB = 0.25 * (normAt(y - 1, x - 1) + normAt(y - 1, x + 1) + normAt(y + 1, x - 1) + normAt(y + 1, x + 1));
            } else if (isB) {
              rawB = c;
              rawG = 0.25 * (normAt(y, x - 1) + normAt(y, x + 1) + normAt(y - 1, x) + normAt(y + 1, x));
              rawR = 0.25 * (normAt(y - 1, x - 1) + normAt(y - 1, x + 1) + normAt(y + 1, x - 1) + normAt(y + 1, x + 1));
            } else {
              rawG = c;
              const h = 0.5 * (normAt(y, x - 1) + normAt(y, x + 1));
              const v = 0.5 * (normAt(y - 1, x) + normAt(y + 1, x));
              if (py === rRow) { rawR = h; rawB = v; }
              else { rawR = v; rawB = h; }
            }
          }

          if (rawR < 0.0) rawR = 0.0;
          if (rawG < 0.0) rawG = 0.0;
          if (rawB < 0.0) rawB = 0.0;

          const sg = writeDevelopedPixel(rgba, outRow + x * 4, rawR, rawG, rawB, rGain, gGain, bGain, srgbLut);
          if ((x & 31) === 0 && (y & 31) === 0) {
            meanAcc += sg;
            varAcc += sg * sg;
            varSamples++;
          }
        }
      }

      ctx.putImageData(stripData, 0, y0);
    }

    srgbLut = null;
    stripData = null;
    const mean = meanAcc / Math.max(1, varSamples);
    const variance = (varAcc / Math.max(1, varSamples)) - mean * mean;
    if (variance <= 0.0004) {
      canvas.width = 0;
      canvas.height = 0;
      return { canvas: null, width: rawW, height: rawH, valid: false };
    }
    return { canvas, width: rawW, height: rawH, valid: true };
  }

  function canvasWithOrientation(srcCanvas, orientation) {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    if (!orientation || orientation === 1) return srcCanvas;

    const rot90 = orientation >= 5 && orientation <= 8;
    const out = document.createElement('canvas');
    out.width = rot90 ? h : w;
    out.height = rot90 ? w : h;
    const ctx = out.getContext('2d', { alpha: false });

    switch (orientation) {
      case 2: ctx.transform(-1, 0, 0, 1, w, 0); break;
      case 3: ctx.transform(-1, 0, 0, -1, w, h); break;
      case 4: ctx.transform(1, 0, 0, -1, 0, h); break;
      case 5: ctx.transform(0, 1, 1, 0, 0, 0); break;
      case 6: ctx.transform(0, 1, -1, 0, h, 0); break;
      case 7: ctx.transform(0, -1, -1, 0, h, w); break;
      case 8: ctx.transform(0, -1, 1, 0, 0, w); break;
      default: break;
    }
    ctx.drawImage(srcCanvas, 0, 0);
    srcCanvas.width = 0;
    srcCanvas.height = 0;
    return out;
  }

  // ---------- Embedded High-Res JPEG Extraction (Universal RAW Fallback) ----------

  function extractEmbeddedJpeg(bytes, parsed) {
    let bestBlob = null;
    let bestSize = 0;

    // 1. Check IFD tags (JpgFromRaw 0x0111 / 0x0201 + length 0x0117 / 0x0202)
    if (parsed && parsed.ifds) {
      for (let i = 0; i < parsed.ifds.length; i++) {
        const ifd = parsed.ifds[i];
        const pairs = [[0x0201, 0x0202], [0x0111, 0x0117]];
        for (let p = 0; p < pairs.length; p++) {
          const offT = ifd[pairs[p][0]];
          const lenT = ifd[pairs[p][1]];
          if (offT && lenT && typeof offT.value === 'number' && typeof lenT.value === 'number') {
            const off = offT.value;
            const len = lenT.value;
            if (len > 40000 && off >= 0 && off + len <= bytes.length && bytes[off] === 0xFF && bytes[off + 1] === 0xD8) {
              if (len > bestSize) {
                bestSize = len;
                bestBlob = new Blob([bytes.subarray(off, off + len)], { type: 'image/jpeg' });
              }
            }
          }
        }
      }
    }

    // 2. Fallback scan for largest JPEG SOI..EOI stream (works for CR3, RAF, NEF, etc.)
    if (!bestBlob) {
      let i = 0;
      while (i + 4 < bytes.length) {
        if (bytes[i] === 0xFF && bytes[i + 1] === 0xD8 && bytes[i + 2] === 0xFF) {
          let j = i + 4;
          while (j + 1 < bytes.length) {
            if (bytes[j] === 0xFF && bytes[j + 1] === 0xD9) {
              const len = (j + 2) - i;
              if (len > 45000 && len > bestSize) {
                bestSize = len;
                bestBlob = new Blob([bytes.subarray(i, j + 2)], { type: 'image/jpeg' });
              }
              i = j + 2;
              break;
            }
            j++;
          }
          if (j + 1 >= bytes.length) break;
        }
        i++;
      }
    }

    return bestBlob;
  }

  function blobToImageAndUrl(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve({ img, blob, revoke: () => URL.revokeObjectURL(url) });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo decodificar la vista RAW.'));
      };
      img.src = url;
    });
  }

  let flashRawPoolPromise = null;

  async function decodeWithFlashRaw(file, wantFullRes, exif) {
    if (!global.Worker || !global.WebAssembly) throw new Error('El navegador no admite el revelado RAW avanzado.');
    if (!flashRawPoolPromise) {
      flashRawPoolPromise = import('./vendor/flashraw/dist/worker.browser.js')
        .then((module) => module.createWorkerPool({ size: 1 }))
        .catch((err) => {
          flashRawPoolPromise = null;
          throw err;
        });
    }

    const pool = await flashRawPoolPromise;
    const raw = await pool.open(file);
    let frame;
    let developedExif = exif;
    try {
      const metadata = raw.metadata || {};
      const camera = metadata.camera || {};
      const exposure = metadata.exposure || {};
      const lens = metadata.lens || {};
      developedExif = {
        ...exif,
        make: camera.make || exif.make,
        model: camera.name || exif.model,
        orientation: metadata.orientation || exif.orientation,
        iso: exposure.iso || exif.iso,
        exposureTime: exposure.exposureTime || exif.exposureTime,
        fNumber: exposure.fNumber || exif.fNumber,
        focalLength: exposure.focalLength || exif.focalLength,
        focalLength35mm: exposure.focalLength35mm || exif.focalLength35mm,
        lensMake: lens.make || exif.lensMake,
        lensModel: lens.model || exif.lensModel
      };
      frame = await raw.decode({
      output: 'rgba8',
      backend: 'auto',
      demosaic: wantFullRes ? 'auto' : 'half-size',
      whiteBalance: 'as-shot',
      noiseReduction: 'medium',
      lumaNoiseReduction: 0.16,
      chromaNoiseReduction: 0.42,
      tone: 'standard',
      crop: true,
      previewFallback: true
      });
    } finally {
      try { await raw.close(); } catch (_) {}
    }

    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: wantFullRes });
    if (!context) throw new Error('No se pudo preparar la imagen RAW.');
    const pixels = frame.data instanceof Uint8ClampedArray
      ? frame.data
      : new Uint8ClampedArray(frame.data);
    context.putImageData(new ImageData(pixels, frame.width, frame.height), 0, 0);
    if (wantFullRes) {
      return {
        img: canvas,
        blob: null,
        revoke: () => {
          canvas.width = 0;
          canvas.height = 0;
        },
        isRaw: true,
        fullRes: frame.source !== 'preview',
        rawMode: frame.source === 'preview' ? 'RAW · vista de cámara' : 'RAW · resolución completa',
        exif: developedExif
      };
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.98));
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) throw new Error('No se pudo crear la previsualización RAW.');

    const loaded = await blobToImageAndUrl(blob);
    return {
      img: loaded.img,
      blob: loaded.blob,
      revoke: loaded.revoke,
      isRaw: true,
      fullRes: false,
      rawMode: frame.source === 'preview' ? 'RAW · vista de cámara' : 'RAW · revelado avanzado',
      exif: developedExif
    };
  }

  async function decodeRawFile(file, options) {
    const opts = options || {};
    const wantFullRes = !!opts.fullRes;
    let buffer = null;
    let view = null;
    let bytes = null;
    let parsed = null;
    let exif = { make: '', model: '', orientation: 1, iso: 0, exposureTime: 0, fNumber: 0 };

    try {
      const header = await file.slice(0, 262144).arrayBuffer();
      const headerBytes = new Uint8Array(header);
      parsed = parseTiffStructure(new DataView(header), headerBytes, 0);
      if (parsed) exif = parsed.exif;
    } catch (_) {}

    try {
      return await decodeWithFlashRaw(file, wantFullRes, exif);
    } catch (err) {
      // Retain the local decoder as a compatibility fallback for unsupported RAW variants.
    }

    buffer = await file.arrayBuffer();
    view = new DataView(buffer);
    bytes = new Uint8Array(buffer);
    parsed = parseTiffStructure(view, bytes, 0);
    if (parsed) exif = parsed.exif;

    // Attempt true 14-bit Bayer decode for Sony ARW & Uncompressed Bayer DNG
    if (parsed) {
      let rawIfd = null;
      let maxPixels = 0;
      for (let i = 0; i < parsed.ifds.length; i++) {
        const ifd = parsed.ifds[i];
        const w = ifd[0x0100] && ifd[0x0100].value;
        const h = ifd[0x0101] && ifd[0x0101].value;
        const comp = ifd[0x0103] && ifd[0x0103].value;
        const spp = (ifd[0x0115] && ifd[0x0115].value) || 1;
        if (w > 1500 && h > 1000 && spp === 1 && (comp === 1 || comp === 32767)) {
          if (w * h > maxPixels) {
            maxPixels = w * h;
            rawIfd = ifd;
          }
        }
      }

      if (rawIfd) {
        const rawW = rawIfd[0x0100].value;
        const rawH = rawIfd[0x0101].value;
        const comp = rawIfd[0x0103].value;
        const bps = (rawIfd[0x0102] && rawIfd[0x0102].value) || 16;
        const stripOffTag = rawIfd[0x0111];
        const stripOff = stripOffTag ? (Array.isArray(stripOffTag.value) ? stripOffTag.value[0] : stripOffTag.value) : 0;

        if (stripOff > 0 && stripOff < bytes.length) {
          const meta = extractSonyMetadata(view, bytes, parsed, rawIfd);
          const wbGains = meta.wbGains;
          const blackLevel = meta.blackLevel ? meta.blackLevel[0] : 512;

          let rawPixels = null;
          if (comp === 32767 && stripOff + rawW * rawH <= bytes.length) {
            rawPixels = decodeArw2Compressed(bytes, stripOff, rawW, rawH, meta.toneCurve);
          } else if (comp === 1 && (bps === 14 || bps === 16) && stripOff + rawW * rawH * 2 <= bytes.length) {
            rawPixels = new Uint16Array(rawW * rawH);
            const pCount = rawW * rawH;
            for (let i = 0; i < pCount; i++) {
              rawPixels[i] = view.getUint16(stripOff + i * 2, parsed.le);
            }
          }

          if (rawPixels) {
            const decOpts = {
              whiteLevel: meta.whiteLevel,
              cfaPattern: meta.cfaPattern,
              isArw2: comp === 32767
            };

            if (wantFullRes) {
              // Stage 2 Lossless 42.4 MP Malvar-He-Cutler 5x5 Demosaicing -> zero intermediate JPEG!
              const fullRes = demosaicFullResMalvar14Bit(rawPixels, rawW, rawH, blackLevel, wbGains, decOpts);
              rawPixels = null;
              bytes = null;
              view = null;
              buffer = null;
              if (fullRes.valid && fullRes.canvas) {
                const oriented = canvasWithOrientation(fullRes.canvas, exif.orientation);
                return {
                  img: oriented,
                  blob: null,
                  revoke: () => {
                    oriented.width = 0;
                    oriented.height = 0;
                  },
                  isRaw: true,
                  fullRes: true,
                  rawMode: comp === 32767 ? 'RAW 42MP Master (ARW2)' : 'RAW 42MP Master Lineal',
                  exif
                };
              }
            } else {
              let demo = demosaicSuperpixel14Bit(rawPixels, rawW, rawH, blackLevel, wbGains, decOpts);
              rawPixels = null;
              if (demo.valid) {
                const rawCanvas = document.createElement('canvas');
                rawCanvas.width = demo.width;
                rawCanvas.height = demo.height;
                const rCtx = rawCanvas.getContext('2d', { alpha: false });
                rCtx.putImageData(new ImageData(demo.rgba, demo.width, demo.height), 0, 0);
                demo.rgba = null;
                demo = null;
                bytes = null;
                view = null;
                buffer = null;
                const oriented = canvasWithOrientation(rawCanvas, exif.orientation);
                const blob = await new Promise((res) => oriented.toBlob(res, 'image/jpeg', 0.98));
                oriented.width = 0;
                oriented.height = 0;
                if (blob) {
                  const loaded = await blobToImageAndUrl(blob);
                  return {
                    img: loaded.img,
                    blob: loaded.blob,
                    revoke: loaded.revoke,
                    isRaw: true,
                    fullRes: false,
                    rawMode: comp === 32767 ? 'RAW 14-bit (ARW2)' : 'RAW 14-bit Lineal',
                    exif
                  };
                }
              }
              demo = null;
            }
          }
        }
      }
    }

    // Fallback: extract embedded full/high-res JPEG inside the RAW container
    const embBlob = bytes ? extractEmbeddedJpeg(bytes, parsed) : null;
    bytes = null;
    view = null;
    buffer = null;
    if (!embBlob) {
      throw new Error('Formato RAW no compatible en este archivo.');
    }

    const loaded = await blobToImageAndUrl(embBlob);
    if (exif.orientation && exif.orientation !== 1) {
      const tmp = document.createElement('canvas');
      tmp.width = loaded.img.naturalWidth;
      tmp.height = loaded.img.naturalHeight;
      tmp.getContext('2d', { alpha: false }).drawImage(loaded.img, 0, 0);
      loaded.revoke();
      const oriented = canvasWithOrientation(tmp, exif.orientation);
      const rotBlob = await new Promise((res) => oriented.toBlob(res, 'image/jpeg', 0.98));
      oriented.width = 0;
      oriented.height = 0;
      const rotLoaded = await blobToImageAndUrl(rotBlob);
      return {
        img: rotLoaded.img,
        blob: rotLoaded.blob,
        revoke: rotLoaded.revoke,
        isRaw: true,
        rawMode: 'RAW Preview HD',
        exif
      };
    }

    return {
      img: loaded.img,
      blob: loaded.blob,
      revoke: loaded.revoke,
      isRaw: true,
      rawMode: 'RAW Preview HD',
      exif
    };
  }

  global.BlueDotRaw = {
    isRawFile,
    parseJpegExif,
    parseTiffStructure,
    decodeRawFile,
    sonyDecrypt,
    decodeArw2Compressed,
    demosaicSuperpixel14Bit,
    demosaicFullResMalvar14Bit,
    extractEmbeddedJpeg
  };
})(window);
