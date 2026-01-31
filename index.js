const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 8080;

// Static assets served from ./src
app.use(express.static(path.join(__dirname, 'src')));

// Optional view engine setup for future EJS templates
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'src', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`__dirname: ${__dirname}`);
  console.log(`__filename: ${__filename}`);
  console.log(`process.cwd(): ${process.cwd()}`);
  console.log('__dirname and process.cwd() can differ if Node is started from another working directory.');
});
