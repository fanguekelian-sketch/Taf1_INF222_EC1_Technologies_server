const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Base de données SQLite
const db = new sqlite3.Database('./blog.db');

// ==================== SCHÉMA BASE DE DONNÉES ====================
// Une seule table : Article
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS articles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titre TEXT NOT NULL,
            contenu TEXT NOT NULL,
            auteur TEXT NOT NULL,
            categorie TEXT,
            tags TEXT,
            date_publication TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Insertion des articles de test
    db.get("SELECT COUNT(*) as count FROM articles", [], (err, row) => {
        if (err) return;
        if (row.count === 0) {
            db.run(`INSERT INTO articles (titre, contenu, auteur, categorie, tags) 
                    VALUES (?, ?, ?, ?, ?)`, 
                    ['Introduction à Express.js', 
                     'Express.js est un framework Node.js pour créer des API RESTful', 
                     'le miel', 
                     'Développement', 
                     'javascript,nodejs,express']);
            
            db.run(`INSERT INTO articles (titre, contenu, auteur, categorie, tags) 
                    VALUES (?, ?, ?, ?, ?)`, 
                    ['La cybersécurité en 2024', 
                     'Les meilleures pratiques pour sécuriser vos applications', 
                     'Admin', 
                     'Sécurité', 
                     'security,cybersecurite']);
            
            db.run(`INSERT INTO articles (titre, contenu, auteur, categorie, tags) 
                    VALUES (?, ?, ?, ?, ?)`, 
                    ['Introduction à Python', 
                     'Python est un langage de programmation puissant et facile à apprendre', 
                     'Admin', 
                     'Développement', 
                     'python,programmation']);
        }
    });
});

// ==================== CONFIGURATION SWAGGER ====================
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Blog API Documentation',
            version: '1.0.0',
            description: 'API RESTful pour la gestion d\'articles',
            contact: {
                name: 'API Support'
            }
        },
        servers: [
            {
                url: `http://localhost:${PORT}`,
                description: 'Serveur de développement'
            }
        ]
    },
    apis: ['./server.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ==================== PAGE D'ACCUEIL ====================
app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Blog API</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; }
                .container { max-width: 1200px; margin: 0 auto; padding: 40px 20px; }
                h1 { color: white; text-align: center; margin-bottom: 30px; font-size: 2.5rem; }
                .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 20px; }
                .card { background: white; border-radius: 10px; padding: 25px; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }
                .card h2 { color: #667eea; margin-bottom: 20px; border-bottom: 2px solid #f0f0f0; padding-bottom: 10px; }
                .endpoint { background: #f8f9fa; padding: 12px; margin: 10px 0; border-radius: 5px; font-family: monospace; font-size: 14px; }
                .method { display: inline-block; font-weight: bold; padding: 2px 8px; border-radius: 3px; margin-right: 10px; }
                .get { background: #28a745; color: white; }
                .post { background: #007bff; color: white; }
                .put { background: #fd7e14; color: white; }
                .delete { background: #dc3545; color: white; }
                .url { color: #666; }
                a { color: #667eea; text-decoration: none; }
                .footer { text-align: center; color: white; margin-top: 30px; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>📝 Blog API - Une seule table : Article</h1>
                <div class="grid">
                    <div class="card">
                        <h2>📄 Articles</h2>
                        <div class="endpoint"><span class="method get">GET</span> <span class="url">/api/articles</span><br><small>Liste complète des articles</small></div>
                        <div class="endpoint"><span class="method get">GET</span> <span class="url">/api/articles/:id</span><br><small>Article par ID</small></div>
                        <div class="endpoint"><span class="method post">POST</span> <span class="url">/api/articles</span><br><small>Créer un article (Code 201)</small></div>
                        <div class="endpoint"><span class="method put">PUT</span> <span class="url">/api/articles/:id</span><br><small>Modifier un article</small></div>
                        <div class="endpoint"><span class="method delete">DELETE</span> <span class="url">/api/articles/:id</span><br><small>Supprimer un article (Code 200)</small></div>
                        <div class="endpoint"><span class="method get">GET</span> <span class="url">/api/search/:query</span><br><small>Recherche par mot-clé (ex: python)</small></div>
                    </div>
                </div>
                <div class="footer">
                    <p>📚 <a href="/api-docs" style="color: white;">Documentation Swagger UI</a> | 
                       📄 <a href="/api/articles" style="color: white;">Voir les articles</a> | 
                       🔍 <a href="/api/search/python" style="color: white;">Rechercher "python"</a></p>
                </div>
            </div>
        </body>
        </html>
    `);
});

// ==================== ROUTE GET /articles ====================
app.get('/articles', (req, res) => {
    res.redirect('/api/articles');
});

// ==================== ROUTES ARTICLES ====================

/**
 * @swagger
 * /api/articles:
 *   get:
 *     summary: Récupère tous les articles
 *     tags: [Articles]
 *     responses:
 *       200:
 *         description: Liste complète des articles au format JSON
 */
app.get('/api/articles', (req, res) => {
    db.all('SELECT * FROM articles ORDER BY date_publication DESC', [], (err, articles) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        res.json({ success: true, count: articles.length, data: articles });
    });
});

/**
 * @swagger
 * /api/articles/{id}:
 *   get:
 *     summary: Consultation d'un article spécifique via son identifiant
 *     tags: [Articles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Article trouvé
 *       404:
 *         description: Article non trouvé
 */
app.get('/api/articles/:id', (req, res) => {
    db.get('SELECT * FROM articles WHERE id = ?', [req.params.id], (err, article) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        if (!article) {
            return res.status(404).json({ success: false, message: "Article non trouvé" });
        }
        res.json({ success: true, data: article });
    });
});

/**
 * @swagger
 * /api/articles:
 *   post:
 *     summary: Ajout d'un nouvel article
 *     tags: [Articles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - titre
 *               - contenu
 *             properties:
 *               titre:
 *                 type: string
 *               contenu:
 *                 type: string
 *               auteur:
 *                 type: string
 *               categorie:
 *                 type: string
 *               tags:
 *                 type: string
 *     responses:
 *       201:
 *         description: Article créé avec succès (Code 201)
 */
app.post('/api/articles', (req, res) => {
    const { titre, contenu, auteur, categorie, tags } = req.body;
    
    if (!titre || !contenu) {
        return res.status(400).json({ success: false, message: "Le titre et le contenu sont obligatoires" });
    }
    
    db.run(
        `INSERT INTO articles (titre, contenu, auteur, categorie, tags) VALUES (?, ?, ?, ?, ?)`,
        [titre, contenu, auteur || 'Anonyme', categorie || '', tags || ''],
        function(err) {
            if (err) {
                return res.status(500).json({ success: false, error: err.message });
            }
            res.status(201).json({ 
                success: true, 
                message: "Article créé avec succès", 
                id: this.lastID 
            });
        }
    );
});

/**
 * @swagger
 * /api/articles/{id}:
 *   put:
 *     summary: Modification d'un article existant
 *     tags: [Articles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Article modifié avec succès
 *       404:
 *         description: Article non trouvé
 */
app.put('/api/articles/:id', (req, res) => {
    const { titre, contenu, auteur, categorie, tags } = req.body;
    const updates = [];
    const values = [];
    
    if (titre) { updates.push('titre = ?'); values.push(titre); }
    if (contenu) { updates.push('contenu = ?'); values.push(contenu); }
    if (auteur) { updates.push('auteur = ?'); values.push(auteur); }
    if (categorie) { updates.push('categorie = ?'); values.push(categorie); }
    if (tags) { updates.push('tags = ?'); values.push(tags); }
    
    values.push(req.params.id);
    
    if (updates.length === 0) {
        return res.status(400).json({ success: false, message: "Aucune donnée à modifier" });
    }
    
    db.run(`UPDATE articles SET ${updates.join(', ')} WHERE id = ?`, values, function(err) {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ success: false, message: "Article non trouvé" });
        }
        res.json({ success: true, message: "Article modifié avec succès" });
    });
});

/**
 * @swagger
 * /api/articles/{id}:
 *   delete:
 *     summary: Suppression définitive d'un article
 *     tags: [Articles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Article supprimé avec succès (Code 200)
 *       404:
 *         description: Article non trouvé
 */
app.delete('/api/articles/:id', (req, res) => {
    db.run('DELETE FROM articles WHERE id = ?', [req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ success: false, message: "Article non trouvé" });
        }
        res.json({ success: true, message: "Article supprimé avec succès" });
    });
});

// ==================== RECHERCHE PAR MOT-CLÉ ====================

/**
 * @swagger
 * /api/search/{query}:
 *   get:
 *     summary: Recherche des articles par mot-clé
 *     tags: [Recherche]
 *     parameters:
 *       - in: path
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Mot-clé à rechercher (ex: python)
 *     responses:
 *       200:
 *         description: Articles filtrés par mot-clé
 */
app.get('/api/search/:query', (req, res) => {
    const query = `%${req.params.query}%`;
    db.all(
        `SELECT * FROM articles WHERE titre LIKE ? OR contenu LIKE ? OR categorie LIKE ? OR tags LIKE ?`,
        [query, query, query, query],
        (err, articles) => {
            if (err) {
                return res.status(500).json({ success: false, error: err.message });
            }
            res.json({ success: true, count: articles.length, data: articles });
        }
    );
});

// ==================== STATISTIQUES ====================
app.get('/api/stats', (req, res) => {
    db.get('SELECT COUNT(*) as total FROM articles', [], (err, row) => {
        res.json({ success: true, total_articles: row.total });
    });
});

// ==================== VOIR TOUTE LA BASE DE DONNÉES ====================
app.get('/debug/db', (req, res) => {
    db.all('SELECT * FROM articles', [], (err, articles) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        res.json({
            success: true,
            table: 'articles',
            count: articles.length,
            data: articles
        });
    });
});
// ==================== ROUTE 404 ====================
app.use((req, res) => {
    res.status(404).json({ 
        success: false, 
        message: "Route non trouvée"
    });
});

// ==================== LANCEMENT DU SERVEUR ====================
app.listen(PORT, () => {
    console.log(`
    ═══════════════════════════════════════════════════════
    ✅ SERVEUR DÉMARRÉ AVEC SUCCÈS !
    ═══════════════════════════════════════════════════════
    
    🌐 Page d'accueil:       http://localhost:${PORT}
    📚 Swagger UI:           http://localhost:${PORT}/api-docs
    📄 GET /articles:        http://localhost:${PORT}/api/articles
    🔍 GET /api/search/python: http://localhost:${PORT}/api/search/python
    📊 Statistiques:         http://localhost:${PORT}/api/stats
    
    ═══════════════════════════════════════════════════════
    `);
});