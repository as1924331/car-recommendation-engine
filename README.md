# CarMatch — Car Preference & Cluster Recommendation Engine

Find up to three vehicles whose attributes most closely match customer preferences.

## Use
Open index.html in a modern browser, choose a CSV/TXT file, and select the dataset measurement scale. Enter preferences and select Find my top matches. The fictional sample data demonstrates the application.

Expected header: Name, Price, Acceleration, Braking, Handling, Mileage. Files may be comma, tab or semicolon separated. Raw measurements use USD, seconds, feet, g and mpg. Already standardized data must use the same reference scale as the preference profile. Match scores are heuristic indicators of similarity, not probabilities; segments are assigned using predefined rules.

All uploaded data is processed locally in the browser. The current deployment is static, so source code remains accessible to visitors and the repository history may retain previous versions.

## Update existing GitHub Pages deployment
Extract the archive. In your existing repository, replace index.html, script.js, engine.js and README.md with the updated versions. Keep the other files, or upload the entire archive contents directly to the repository root. Commit changes to main. Your existing website URL stays the same as long as repository, username and domain remain unchanged.

For local testing, open index.html, click Try sample data, then Find my top matches. Cedar Eco should be first with a distance of 0.000 and fit score of 100.0%. Optional calculation tests: node test-engine.js.
