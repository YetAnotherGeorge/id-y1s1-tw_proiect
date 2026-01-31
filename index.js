const path = require('path');
const fs = require('fs');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 8080;

// Static assets served from ./src
app.use(express.static(path.join(__dirname, 'src')));

// Optional view engine setup for future EJS templates
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.get([ '/', '/index', '/home' ], (_req, res) => {
   res.render('pagini/index', { title: 'AnveloMax' });
});

app.get(/.*/, (req, res) => {
   const requested = (req.path || '').replace(/^\/+|\/+$/g, '') || 'index';
   const page = requested.split('/')[ 0 ];
   const viewFile = path.join(__dirname, 'views', 'pagini', `${ page }.ejs`);

   if (fs.existsSync(viewFile)) {
      return res.render(`pagini/${ page }`, { title: page });
   }

   res.status(404).render('pagini/404', { title: 'Pagina nu a fost gasita' });
});

app.listen(PORT, () => {
   console.log(`Server running at http://localhost:${ PORT }`);
   console.log(`__dirname: ${ __dirname }`);
   console.log(`__filename: ${ __filename }`);
   console.log(`process.cwd(): ${ process.cwd() }`);
   console.log('__dirname and process.cwd() can differ if Node is started from another working directory.');
});
