# Car Preference & Cluster Recommendation Engine

A dependency-free HTML/CSS/JavaScript port of Aman Singh's 263-line VB.NET application. All uploaded files and calculations remain in browser memory. No server, database, npm install, Statistica, COM automation, or external API is required. Reload the page to clear uploaded data.

## Run locally
1. Extract the ZIP into a folder.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
3. Click **Try sample data** to load seven fictional profiles.
4. Click **Find my top matches**. The default exact match is Cedar Eco, distance 0.000, fit 100.0%.
5. Upload your own CSV/TXT, select the correct dataset scale and preference scale, and run.

## Dataset format and validation
Use UTF-8 and include a header row. Examples use comma separators; tab and semicolon are supported. Quoted fields, escaped quotation marks, CRLF and BOM are supported. Column order can vary when recognizable header names are used. If a legacy file has unknown headers, use the first-six-column option (original VB.NET layout).

```csv
Name,Price,Acceleration,Braking,Handling,Mileage
Cedar Eco,-0.5,0.5,0.0,0.2,1.0
"Juniper, Sport",1.2,-1.2,-0.5,1.2,-1.4
```

This example uses Z-scores. Select standardized dataset values. Do not select raw measurements for this example. If using raw data, units must be USD, seconds, feet, g and mpg respectively. The original benchmark is fixed:

| Attribute | Mean | SD |
|---|---:|---:|
| Price | 16850 | 8450 |
| Acceleration | 10.45 | 2.15 |
| Braking | 142.3 | 11.2 |
| Handling | 0.785 | 0.065 |
| Mileage | 25.8 | 5.4 |

Raw data and raw preferences are converted using (x − mean) / SD. Already-standardized values are unchanged. Their Z-scores must have been computed with the same benchmark; that cannot be verified from a CSV alone. The app warns about extreme scores and likely scale mismatches. It does not silently infer, clip, or rescale standardized data. Raw negative values are rejected. Numeric amounts must use a decimal point, no currency symbols or thousands separators. Blank data rows are ignored; any malformed nonblank row rejects the entire dataset and reports up to five row errors. Maximum upload is 10 MB; magnitudes above 1e12 are rejected as unsupported.

## Statistical logic
- Equal-weight Euclidean distance over five standardized attributes.
- Cluster 3 if handling Z < -3 or braking Z < -3.
- Otherwise Cluster 2 if price Z > 0.4 or mileage Z < -0.8.
- Otherwise Cluster 1.
- Rank ascending distance; exact ties follow dataset order.
- Return up to three cars.
- Fit score = max(0, 100 − 20 × distance). It is a heuristic, not a probability.
- No actual learned clustering is performed. Prefer using real cluster labels from a trained model if the goal is fitted segmentation.

## Deploy free on GitHub Pages
This is suitable for a public portfolio or personal project. Under GitHub Free, use a public repository; future hosting policy is not guaranteed, and public source files are visible to others. Do not upload confidential data or proprietary datasets to the repository.

1. Sign in to https://github.com/ and select **New repository**: https://github.com/new.
2. Name it `car-recommendation-engine` and select **Public**. Create the repository.
3. Extract this ZIP and upload its contents (not the ZIP and not an enclosing folder) to the repository root: `index.html`, `style.css`, `script.js`, `engine.js`, `sample-cars.csv`, `README.md` and optionally `test-engine.js` and `.nojekyll`. Commit them to `main`.
4. Open repository **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and Save.
6. Wait for the deployment to finish. Open the URL displayed in the Pages settings. It will normally look like `https://YOUR-USERNAME.github.io/car-recommendation-engine/`.
7. To update the application, commit changes to the same branch. The site redeploys automatically.

Official guide: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

GitHub provides a free subdomain/HTTPS under the eligible plan; custom domains may cost money. This ZIP is deployment-ready but not published to GitHub by the conversion.

## Tests
Optional development command (Node.js required only for these tests):
```
node test-engine.js
```
The test suite checks ranking, the original fit/cluster formulas, raw/Z-score equivalence, strict CSV parsing, delimiter detection, tie ordering, and format validation.
