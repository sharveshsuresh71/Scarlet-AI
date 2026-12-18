import { copyFile, mkdir, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const source = resolve(process.argv[2] || 'build/scarlet-final/scarlet-investigation.mp4');
const destination = resolve(process.argv[3] || 'out/media/scarlet-investigation.mp4');

try {
  const info = await stat(source);
  if (!info.isFile() || info.size < 1024) throw new Error('The assembled film is missing or unexpectedly small.');
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
  console.log(`Published ${info.size.toLocaleString()} bytes to ${destination}`);
} catch (error) {
  console.error(`Could not publish the film: ${error.message}`);
  process.exitCode = 1;
}
