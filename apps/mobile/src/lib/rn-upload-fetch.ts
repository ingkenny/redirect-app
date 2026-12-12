// TEMPORARY shim until @redirect/shared uploads ArrayBuffers in React Native.
// shared's uploadPhoto sends `{ uri }` photos as multipart FormData, which fails in RN with
// "Unsupported FormDataPart implementation". This fetch (given to the Supabase client) spots
// such uploads, reads the file into an ArrayBuffer and sends it as the raw body instead.

type RnFormDataPart = { fieldName?: string; string?: string; uri?: string; type?: string };
type RnFormData = FormData & { getParts?: () => RnFormDataPart[] };

function filePartOf(body: unknown): { file: RnFormDataPart; parts: RnFormDataPart[] } | null {
  if (typeof FormData === 'undefined' || !(body instanceof FormData)) return null;
  const parts = (body as RnFormData).getParts?.() ?? [];
  const file = parts.find((p) => typeof p.uri === 'string');
  return file ? { file, parts } : null;
}

/** Reads a local file (file://, content://, ph://) into memory. */
function readFileBytes(uri: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as ArrayBuffer);
    xhr.onerror = () => reject(new Error('Could not read the photo from the device'));
    xhr.responseType = 'arraybuffer';
    xhr.open('GET', uri);
    xhr.send();
  });
}

export const rnUploadFetch: typeof fetch = async (input, init) => {
  const upload = filePartOf(init?.body);
  if (!upload) return fetch(input, init);

  const bytes = await readFileBytes(upload.file.uri!);
  const headers = new Headers(init?.headers);
  headers.set('content-type', upload.file.type || 'image/jpeg');
  const cacheControl = upload.parts.find((p) => p.fieldName === 'cacheControl')?.string;
  if (cacheControl) headers.set('cache-control', `max-age=${cacheControl}`);
  return fetch(input, { ...init, headers, body: bytes });
};
