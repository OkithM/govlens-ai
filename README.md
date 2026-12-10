# GovLens AI
Local multilingual assistant for preparing Sri Lankan government forms. The practice form works without an API key.

## Run on Windows
Install Node.js 22.13 or newer. In this folder run `npm.cmd ci`. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` there for live analysis and questions. `GEMINI_MODEL` defaults to `gemini-flash-latest` and must support PDF input, structured output and Google Search. Start with `npm.cmd run dev` and open http://127.0.0.1:3000. For the production build run `npm.cmd run build`, then `npm.cmd start`. Restart after changing the environment.

## Use
Choose English, Sinhala or Tamil. Upload a blank PDF, JPG or PNG (12 MB maximum) and consent to Gemini analysis, or open the fictional practice form. Review each question and the original label. Under **Autofill from a document**, choose an ID, passport or supporting file. Edit and select the values to apply. The recognized text is available for manual corrections, including fields the matcher missed.

The checklist cites pages of the uploaded form. In **Ask a question**, enter a general question without personal details. Enable official source lookup for instructions missing from the upload. Search responses display passages backed by government-domain grounding references. Verify requirements with the issuing authority.

Review answers and download an answer sheet for any readable form. When all answered fields reliably match fillable PDF text fields, preview and download the original filled PDF. Unsupported scripts or PDF features can require the answer sheet. Review letters and edit their wording before download.

## Data handling
The local server sends only a consented blank form, its PDF field names, or public form context and the typed general question to Gemini. Google's own service terms and retention apply. Private documents, OCR results, form answers and letters are processed in browser memory. Fonts, OCR workers and English, Sinhala and Tamil recognition data are served locally. No account, database, persistent session or applicant-content logging is used. Refreshing, closing the tab or choosing **End session** clears the app state. User downloads remain on disk.

## Verification
Run `npm.cmd run typecheck` and `npm.cmd run build`. Test each language with the practice form, review local autofill before applying it, and preview a PDF. For a live integration check, use a public blank form with a configured Gemini key.
