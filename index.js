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

const eroriConfig = JSON.parse(
   fs.readFileSync(path.join(__dirname, 'erori.json'), 'utf-8')
);

const buildErrorPayload = (code, detalii) => {
   const match = (eroriConfig.info_erori || []).find(e => `${ e.identificator }` === `${ code }`);
   const base = eroriConfig.cale_baza || '';
   const chosen = match || eroriConfig.eroare_default || {};

   return {
      titlu: chosen.titlu || 'Eroare',
      text: chosen.text || 'A apărut o eroare.',
      imagine: chosen.imagine ? `${ base.replace(/\/$/, '') }/${ chosen.imagine.replace(/^\//, '') }` : undefined,
      detalii,
      statusCode: chosen.status ? Number(chosen.identificator) || 500 : 200
   };
};

const renderError = (res, code, detalii) => {
   const payload = buildErrorPayload(code, detalii);
   res.status(payload.statusCode).render('pagini/eroare', payload, (err, html) => {
      if (err) return res.status(500).send('Eroare server');
      res.send(html);
   });
};

const renderWithFallback = (res, view, locals = {}) => {
   res.render(view, locals, (err, html) => {
      if (err) {
         const message = err.message || '';
         if (message.startsWith('Failed to lookup view')) {
            return renderError(res, 404);
         }
         return renderError(res, 500, message);
      }

      res.send(html);
   });
};

app.get([ '/', '/index', '/home' ], (_req, res) => {
   renderWithFallback(res, 'pagini/index', { title: 'AnveloMax' });
});

app.get(/.*/, (req, res) => {
   const requested = (req.path || '').replace(/^\/+|\/+$/g, '') || 'index';
   const page = requested.split('/')[ 0 ];
   renderWithFallback(res, `pagini/${ page }`, { title: page });
});

app.listen(PORT, () => {
   console.log(`Server running at http://localhost:${ PORT }`);
   console.log(`__dirname: ${ __dirname }`);
   console.log(`__filename: ${ __filename }`);
   console.log(`process.cwd(): ${ process.cwd() }`);
   console.log('__dirname and process.cwd() can differ if Node is started from another working directory.');
});
