
import fs from 'fs';
import pdf from 'pdf-parse/lib/pdf-parse.js';
import { createWorker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from '@napi-rs/canvas';

// OCR for image files
async function recognizeImage(worker, image) {
  const { data } = await worker.recognize(image);

  if (!data.text.trim()) {
    throw new Error('No readable text found in the image.');
  }

  return data.text;
}

// OCR for scanned PDFs
async function recognizeScannedPDF(filePath, worker) {
  const fileData = new Uint8Array(fs.readFileSync(filePath));

  const document = await pdfjsLib.getDocument({
    data: fileData,
  }).promise;

  let completeText = '';

  try {
    console.log(`Scanned PDF detected: ${document.numPages} page(s)`);

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      console.log(`Processing scanned PDF page ${pageNumber}...`);

      const page = await document.getPage(pageNumber);

      // Higher scale improves OCR accuracy
      const viewport = page.getViewport({ scale: 2 });

      const canvas = createCanvas(
        Math.ceil(viewport.width),
        Math.ceil(viewport.height)
      );

      const context = canvas.getContext('2d');

      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      const imageBuffer = canvas.toBuffer('image/png');

      const { data } = await worker.recognize(imageBuffer);

      completeText +=
        `\n--- PAGE ${pageNumber} ---\n${data.text}\n`;

      console.log(`Page ${pageNumber} OCR completed.`);
    }

    return completeText.trim();
  } finally {
    await document.destroy();
  }
}

// Main text extraction function
export async function extractText(filePath, mimeType) {
  console.log('\n========== OCR PROCESS STARTED ==========');
  console.log('File:', filePath);
  console.log('File Type:', mimeType);

  const worker = await createWorker('eng');

  try {
    let extractedText = '';

    if (mimeType === 'application/pdf') {
      console.log('Checking PDF text layer...');

      const pdfData = await pdf(fs.readFileSync(filePath));

      if (pdfData.text.trim().length > 20) {
        extractedText = pdfData.text;

        console.log('Text-based PDF detected.');
        console.log('PDF text extracted successfully.');
      } else {
        console.log('No readable text layer. Starting scanned PDF OCR...');

        extractedText = await recognizeScannedPDF(
          filePath,
          worker
        );
      }
    } else if (mimeType?.startsWith('image/')) {
      console.log('Image invoice detected. Starting Tesseract OCR...');

      extractedText = await recognizeImage(worker, filePath);
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }

    if (!extractedText.trim()) {
      throw new Error('No readable text could be extracted.');
    }

    console.log('\n========== OCR RESULT ==========');
    console.log(extractedText.slice(0, 5000));
    console.log('================================\n');

    return extractedText;
  } finally {
    await worker.terminate();
  }
}
