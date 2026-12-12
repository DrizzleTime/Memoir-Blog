import { load, type ExpandedTags } from "exifreader";

export interface ExifData {
  make?: string;
  model?: string;
  fNumber?: string;
  exposureTime?: string;
  iso?: number;
  focalLength?: string;
  dateTimeOriginal?: string;
  width?: number;
  height?: number;
}

const exifFields = [
  "Make",
  "Model",
  "FNumber",
  "ExposureTime",
  "ISOSpeedRatings",
  "ISOSpeed",
  "FocalLength",
  "DateTimeOriginal",
  "PixelXDimension",
  "PixelYDimension",
];

export function readExifTags(bytes: Uint8Array) {
  const hasExifPrefix = [0x45, 0x78, 0x69, 0x66, 0, 0].every(
    (byte, index) => bytes[index] === byte
  );

  return load(hasExifPrefix ? bytes.subarray(6) : bytes, {
    expanded: true,
    includeTags: { exif: exifFields },
  }).exif;
}

function rationalValue(value?: [number, number]) {
  if (!value) return undefined;
  const result = value[0] / value[1];
  return Number.isFinite(result) && result > 0 ? result : undefined;
}

export function formatExif(tags: ExpandedTags["exif"]): ExifData | null {
  if (!tags) return null;

  const data: ExifData = {};
  const make = tags.Make?.value[0]?.trim();
  const model = tags.Model?.value[0]?.trim();
  const fNumber = rationalValue(tags.FNumber?.value);
  const exposure = rationalValue(tags.ExposureTime?.value);
  const focalLength = rationalValue(tags.FocalLength?.value);
  const isoValue = tags.ISOSpeed?.value ?? tags.ISOSpeedRatings?.value;
  const iso = Array.isArray(isoValue) ? isoValue[0] : isoValue;
  const date = tags.DateTimeOriginal?.value[0];

  if (make) data.make = make;
  if (model) data.model = model;
  if (fNumber) data.fNumber = `f/${fNumber}`;
  if (exposure) {
    data.exposureTime = exposure >= 1 ? `${exposure}s` : `1/${Math.round(1 / exposure)}s`;
  }
  if (iso) data.iso = iso;
  if (focalLength) data.focalLength = `${focalLength}mm`;
  if (date) data.dateTimeOriginal = date.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3");
  if (tags.PixelXDimension?.value) data.width = tags.PixelXDimension.value;
  if (tags.PixelYDimension?.value) data.height = tags.PixelYDimension.value;

  return Object.keys(data).length ? data : null;
}
