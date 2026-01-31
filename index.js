const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 8080;

// Static assets served from ./src
app.use(express.static(path.join(__dirname, 'src')));

// Optional view engine setup for future EJS templates
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const renderWithFallback = (res, view, locals = {}) => {
   res.render(view, locals, (err, html) => {
      if (err) {
         const message = err.message || '';

         if (message.startsWith('Failed to lookup view')) {
            return res.status(404).render('pagini/404', { title: 'Pagina nu a fost gasita' }, (err404, html404) => {
               if (err404) {
                  return res.status(500).render('pagini/500', { title: 'Eroare server', eroare: err404.message }, (err500, html500) => {
                     if (err500) return res.status(500).send('Eroare server');
                     res.send(html500);
                  });
               }
               res.send(html404);
            });
         }

         return res.status(500).render('pagini/500', { title: 'Eroare server', eroare: message }, (err500, html500) => {
            if (err500) return res.status(500).send('Eroare server');
            res.send(html500);
         });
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
