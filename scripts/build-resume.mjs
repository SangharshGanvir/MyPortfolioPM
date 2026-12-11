// Builds the résumé PDFs from design-assets/resume/resume.html with headless Chrome.
//
//   npm run resume
//
// - Web copy (no phone numbers) -> public/Sangharsh_Ganvir_Senior_Product_Designer_Resume.pdf
//   This is the file the site's "Resume" and "Download CV" buttons serve.
// - Full copy (with phone numbers) -> design-assets/resume/private/Sangharsh_Ganvir_Senior_Product_Designer_Resume-full.pdf
//   Only built when design-assets/resume/private/contact.json exists, e.g.
//     { "phones": ["+91 98xxxxxxxx", "98xxxxxxxx"] }
//   The private/ folder is git-ignored so the numbers never reach the public repo.
//
// Set CHROME_PATH if Chrome or Edge isn't in a standard location.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
const SOURCE = join(ROOT, 'design-assets/resume/resume.html');
const PRIVATE_DIR = join(ROOT, 'design-assets/resume/private');
const WEB_PDF = join(ROOT, 'public/Sangharsh_Ganvir_Senior_Product_Designer_Resume.pdf');
const FULL_PDF = join(PRIVATE_DIR, 'Sangharsh_Ganvir_Senior_Product_Designer_Resume-full.pdf');

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome/Edge not found. Set CHROME_PATH to its executable.');

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const source = readFileSync(SOURCE, 'utf8');
if (!source.includes('<!--PHONE-->')) throw new Error('resume.html is missing the <!--PHONE--> placeholder.');

function print(html, outFile) {
  const work = join(tmpdir(), `resume-build-${process.pid}`);
  mkdirSync(work, { recursive: true });
  const page = join(work, 'resume.html');
  writeFileSync(page, html);
  try {
    execFileSync(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--no-pdf-header-footer',
      `--user-data-dir=${join(work, 'profile')}`,
      `--print-to-pdf=${outFile}`,
      pathToFileURL(page).href,
    ], { stdio: 'ignore', timeout: 60_000 });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  console.log(`Wrote ${outFile.replace(ROOT, '.')}`);
}

// Web copy: contact line without phone numbers.
print(source.replace('<!--PHONE-->', ''), WEB_PDF);

// Full copy, only if the private contact file is present.
const contactFile = join(PRIVATE_DIR, 'contact.json');
if (existsSync(contactFile)) {
  const { phones = [] } = JSON.parse(readFileSync(contactFile, 'utf8'));
  const phoneHtml = phones.length ? `<span>${escapeHtml(phones.join(' / '))}</span>` : '';
  print(source.replace('<!--PHONE-->', phoneHtml), FULL_PDF);
} else {
  console.log('Skipped the full copy: no design-assets/resume/private/contact.json.');
}
