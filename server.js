// server.js
// 1.importer les librairies
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path'); // on ajoute les path pour gerer les chemins
const app = express();
const SERVEUR_HOST = '0.0.0.0'; // utiliser 0.0.0.0 pour ecouter toutes les interface
const PORT = process.env.PORT || 3000; // utiliser le PORT fourni par l'environnement, sinon utiliser 3000 par defaut

// middleware pour traiter les donnés de formulaire
app.use(express.urlencoded({ extended: true }));
// definir EJS comme moteur de templating(sera utilisé pour l'affichage)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// creer la base de données sqlite
const DB_PATH = path.join(__dirname, 'blog.db');
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Erreur DB :', err.message);
    } else {
        console.log(`connecté à la base de donnéés SQLite : blog.db`);

        //creer la table des articles
        db.run(`
            CREATE TABLE IF NOT EXISTS articles(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT null,
            content TEXT NOT null,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
            if (err) {
                console.error('Erreur de table :', err.message);
            } else {
                console.log('table "articles" vérifiée/créée.');
            }
        });
    }
});
// route 1: page d'accueil
app.get('/', (req, res) => {
    db.all('SELECT * FROM articles ORDER BY created_at DESC', [], (err, rows) => {
        if (err) {
            res.status(500).send('Erreur lors de la recuperation des articles');
            return;
        }
        res.render('index', { articles: rows });
    });
});
//route 2: Afficher le formulaires
app.get('/new', (req, res) => {
    res.render('new');
});
//route 3: Traiter l'envoi
app.post('/articles', (req, res) => {
    const { title, content } = req.body;
    if (!title || !content) {
        res.status(400).send('le titre et le contenuesont obligatoires.');
        return;
    }
    const sql = `INSERT INTO articles(title, content) VALUES (?, ?)`;
    db.run(sql, [title, content], function (err) {
        if (err) {
            console.error('Erreur insertion article:', err.message);
            res.status(500).send('Erreur lors de ls publication de l\'article.');
            return;
        }
        res.redirect('/');
    });
});
// route 4:Afficher un articles specifique par son ID
app.get('/article/:id', (req, res) => {
    //recuperer ID
    const articleID = req.params.id;

    db.get('SELECT * FROM articles WHERE id=?', [articleID], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).send('Erreur lors de la recuperation de l\'article.');
        }
        // si aucun article n'est trouvé
        if (!row) {
            return res.status(404).send('Article non trouvé');
        }
        // rendre la vue 'show' en lui passant les données de l'article
        res.render('show', { article: row });
    });
});
// route 5: supprimer un article par son ID
app.post('/article/delete/:id', (req, res) => {
    const articleID = req.params.id;

    db.run('DELETE FROM articles WHERE id=?', [articleID], function (err) {
        if (err) {
            console.error('Erreur suppression:', err.message);
            return res.status(500).send('Erreur lors de la suppression de l\'article.');
        }
        console.log(`Article ID ${articleID} supprimé.`);
        //rediriger vers la page suppression
        res.redirect('/');
    });
});
// route 6A: Afficher le formulaire de modif
app.get('/edit/:id', (req, res) => {
    const articleID = req.params.id;

    db.get('SELECT * FROM articles WHERE id = ?', [articleID], (err, row) => {
        if (err) {
            return res.status(404).send('Article nom trouvé pour modification.');
        }
        // Rendre la vue 'edit' en passant les données
        res.render('edit', { article: row });
    });
});
// route 6B: traiter le formulaires de modification
app.post('/edit/:id', (req, res) => {
    const articleID = req.params.id;
    const { title, content } = req.body;

    if (!title || !content) {
        return res.status(400).send('Le titre er le contenu sont obligatoires');
    }

    const sql = `UPDATE articles SET title= ?, content= ? WHERE id= ?`;
    db.run(sql, [title, content, articleID], function (err) {
        if (err) {
            console.error('Erreur de mise à jour:', err.message);
            return res.status(500).send('Erreur lors de la mise à jour de l\'article.');
        }
        console.log(`Article ID ${articleID} mise à jour.`);

        res.redirect(`/article/${articleID}`);
    });
});
// démarer le serveur
app.listen(PORT, SERVEUR_HOST, () => {
    console.log(`serveur démarré sur http://${SERVEUR_HOST}:${PORT}`);
    console.log('Serveur démarré.');
});