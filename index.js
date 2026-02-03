import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import * as sass from 'sass';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

const obGlobal = {
   obErori: null,
   folderScss: path.join(__dirname, 'src', 'scss'),
   folderCss: path.join(__dirname, 'src', 'styles')
};

const vect_foldere = [ 'temp', 'backup' ];
vect_foldere.forEach(numeFolder => {
   const caleFolder = path.join(__dirname, numeFolder);
   if (!fs.existsSync(caleFolder)) {
      fs.mkdirSync(caleFolder, { recursive: true });
   }
});

fs.mkdirSync(obGlobal.folderScss, { recursive: true });
fs.mkdirSync(obGlobal.folderCss, { recursive: true });

// Static assets served from ./src (but don't auto-serve index.html so EJS routes handle '/')
app.use(express.static(path.join(__dirname, 'src'), { index: false }));

// inject ip
app.use((req, res, next) => {
   res.locals.clientIp = req.ip;
   next();
});

// Optional view engine setup for future EJS templates
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const normalizaImagine = (base, img) => {
   if (!img) return undefined;
   if (img.startsWith('http://') || img.startsWith('https://')) return img;
   if (img.startsWith('/')) return img;
   return `${ base.replace(/\/$/, '') }/${ img.replace(/^\//, '') }`;
};

const initErori = () => {
   try {
      const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'erori.json'), 'utf-8'));
      const base = json.cale_baza || '';
      const info_erori = (json.info_erori || []).map(e => ({
         ...e,
         imagine: normalizaImagine(base, e.imagine)
      }));
      const eroare_default = json.eroare_default ? {
         ...json.eroare_default,
         imagine: normalizaImagine(base, json.eroare_default.imagine)
      } : {};
      obGlobal.obErori = { ...json, cale_baza: base, info_erori, eroare_default };
   } catch (err) {
      console.error('initErori a eșuat:', err);
      obGlobal.obErori = {
         cale_baza: '',
         eroare_default: { titlu: 'Eroare', text: 'A apărut o problemă.', imagine: undefined },
         info_erori: []
      };
   }
};

const afisareEroare = (res, identificator, titlu, text, imagine, detalii) => {
   const cfg = obGlobal.obErori || {};
   const base = cfg.cale_baza || '';
   const gasita = identificator !== undefined && identificator !== null
      ? (cfg.info_erori || []).find(e => `${ e.identificator }` === `${ identificator }`)
      : null;
   const fallback = cfg.eroare_default || {};
   const sursa = gasita || fallback;

   const payload = {
      titlu: titlu || sursa.titlu || 'Eroare',
      text: text || sursa.text || 'A apărut o eroare.',
      imagine: normalizaImagine(base, imagine || sursa.imagine),
      detalii
   };

   const statusCode = sursa.status ? Number(sursa.identificator) || 500 : 200;

   res.status(statusCode).render('pagini/eroare', payload, (err, html) => {
      if (err) return res.status(500).send('Eroare server');
      res.send(html);
   });
};

const renderWithFallback = (res, view, locals = {}) => {
   console.log(`Rendering view: ${ view } with locals:`, locals);
   res.render(view, locals, (err, html) => {
      if (err) {
         const message = err.message || '';
         if (message.startsWith('Failed to lookup view')) {
            return afisareEroare(res, 404);
         }
         return afisareEroare(res, 500, undefined, undefined, undefined, message);
      }

      res.send(html);
   });
};

const copiazaBackupCss = (caleCss) => {
   if (!fs.existsSync(caleCss)) return;
   try {
      const relativ = path.relative(obGlobal.folderCss, caleCss);
      const destinatie = path.join(__dirname, 'backup', 'resurse', 'css', relativ);
      fs.mkdirSync(path.dirname(destinatie), { recursive: true });
      fs.copyFileSync(caleCss, destinatie);
   } catch (err) {
      console.error('Eroare copiere CSS în backup:', err);
   }
};

const compileazaScss = (caleScss, caleCss) => {
   const caleScssAbs = path.isAbsolute(caleScss)
      ? caleScss
      : path.join(obGlobal.folderScss, caleScss);

   const cssImplicit = `${ path.parse(caleScssAbs).name }.css`;
   const caleCssAbs = caleCss
      ? (path.isAbsolute(caleCss) ? caleCss : path.join(obGlobal.folderCss, caleCss))
      : path.join(obGlobal.folderCss, cssImplicit);

   copiazaBackupCss(caleCssAbs);

   try {
      const rezultat = sass.compile(caleScssAbs, {
         style: 'expanded',
         loadPaths: [ path.join(__dirname, 'node_modules') ],
         quietDeps: true
      });
      fs.mkdirSync(path.dirname(caleCssAbs), { recursive: true });
      fs.writeFileSync(caleCssAbs, rezultat.css);
      console.log(`Compilat SCSS: ${ caleScssAbs } -> ${ caleCssAbs }`);
   } catch (err) {
      console.error(`Eroare la compilarea SCSS ${ caleScssAbs }:`, err);
   }
};

const compileazaToateScss = () => {
   try {
      const fisiere = fs.readdirSync(obGlobal.folderScss);
      fisiere.filter(f => f.endsWith('.scss')).forEach(f => compileazaScss(f));
   } catch (err) {
      console.error('Eroare la compilarea inițială SCSS:', err);
   }
};

const urmaresteScss = () => {
   try {
      fs.watch(obGlobal.folderScss, (eventType, filename) => {
         if (!filename || !filename.endsWith('.scss')) return;
         const caleCompleta = path.join(obGlobal.folderScss, filename);
         if (!fs.existsSync(caleCompleta)) return;
         compileazaScss(caleCompleta);
      });
   } catch (err) {
      console.error('Eroare la urmărirea folderului SCSS:', err);
   }
};

app.get('/favicon.ico', (_req, res) => {
   res.sendFile(path.join(__dirname, 'src', 'res', 'img', 'favicon', 'favicon.ico'));
});

app.get(/^\/resurse(\/.*)?$/, (req, res, next) => {
   const requestedPath = req.path || '';
   const basename = path.basename(requestedPath);
   const endsWithSlash = requestedPath.endsWith('/');
   const hasExtension = basename.includes('.') && !endsWithSlash;

   if (endsWithSlash || !hasExtension) {
      return afisareEroare(res, 403);
   }

   return next();
});

app.get(/\.ejs$/, (_req, res) => {
   afisareEroare(res, 400);
});

app.get([ '/', '/index', '/home' ], (_req, res) => {
   console.log('Răspundem la /, /index sau /home');
   renderWithFallback(res, 'pagini/index', { title: 'AnveloMax' });
});

app.get(/.*/, (req, res) => {
   const requested = (req.path || '').replace(/^\/+|\/+$/g, '') || 'index';
   const page = requested.split('/')[ 0 ];
   renderWithFallback(res, `pagini/${ page }`, { title: page });
});

app.listen(PORT, () => {
   initErori();
   compileazaToateScss();
   urmaresteScss();
   console.log(`Server running at http://localhost:${ PORT }`);
   console.log(`__dirname: ${ __dirname }`);
   console.log(`__filename: ${ __filename }`);
   console.log(`process.cwd(): ${ process.cwd() }`);
   console.log('__dirname and process.cwd() can differ if Node is started from another working directory.');
});