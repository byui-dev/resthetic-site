// Minimal Express server for the Resthetic Home Decor static site.
// Serves everything in this folder as-is and falls back to index.html
// for any unmatched route (handy if you add client-side routing later).

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname), { extensions: ["html"] }));

app.use((req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Resthetic site running on http://localhost:${PORT}`);
});
