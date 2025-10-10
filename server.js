const { MongoClient, ObjectId } = require('mongodb');
const express = require('express');
const multer = require('multer');
const upload = multer();
const sanitizeHTML = require('sanitize-html');
const fse = require('fs-extra');
const sharp = require('sharp');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const AnimalCard = require('./src/components/AnimalCard').default;
let db;


fse.ensureDirSync(path.join("public", 'uploaded-photo'));
const app = express();

app.set('view engine', 'ejs');
app.set('views', './views');
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
function logger(req, res, next) {
    res.set("WWW-Authenticate", "Basic realm='Admin Area'")
    if (req.headers.authorization == "Basic YWRtaW46YWRtaW4=") {
        next()
    }
    else {
        console.log(req.headers.authorization, "no auth")
        res.status(401).send("You must be logged in to see this area")
    }
};


app.get('/', async (req, res) => {
    const allAnimals = await db.collection('animals').find().toArray();
    const generatedHTML = ReactDOMServer.renderToString(
        <div className="container">
            {!allAnimals.length && <p>There are no animals yet, the admin needs to add a few.</p>}
            <div className="animal-grid mb-3">
                {allAnimals.map(animal => (
                    <AnimalCard key={animal._id} name={animal.name} species={animal.species} photo={animal.photo} id={animal._id} readOnly={true} />
                ))}
            </div>
            <p>
                <a href="/admin">Login / manage the animal listings.</a>
            </p>
        </div>
    )
    res.render("home", { generatedHTML });
});

app.use(logger)
app.get('/admin', (req, res) => {
    res.render("admin");
});
app.get('/api/animals', async (req, res) => {
    const allAnimals = await db.collection('animals').find().toArray();
    res.json(allAnimals);
});

app.post('/create-animal', upload.single('photo'), ourCleanUp, async (req, res) => {
    if (req.file) {
        const photofilename = `${Date.now()}.jpg`
        await sharp(req.file.buffer).resize(844, 456).jpeg({ quality: 60 }).toFile(path.join("public", "uploaded-photo", photofilename))
        req.cleanData.photo = photofilename
    }

    console.log(req.file, req.body);
    const info = await db.collection("animals").insertOne(req.cleanData);
    const newAnimal = await db.collection("animals").findOne({ _id: new ObjectId(info.insertedId) });
    res.send("thanks for the data", newAnimal);

});

app.delete("/animal/:id", async (req, res) => {
    if (typeof req.params.id != "string") req.params.id = ""
    const doc = await db.collection("animals").findOne({ _id: new ObjectId(req.params.id) })
    if (doc.photo) {
        fse.remove(path.join("public", "uploaded-photo", doc.photo))
    }
    db.collection("animals").deleteOne({ _id: new ObjectId(req.params.id) })
    res.send("Good job")
})

app.post("/update-animal", upload.single("photo"), ourCleanUp, async (req, res) => {
    if (req.file) {
        // if they are uploading a new photo
        const photofilename = `${Date.now()}.jpg`
        await sharp(req.file.buffer).resize(844, 456).jpeg({ quality: 60 }).toFile(path.join("public", "uploaded-photo", photofilename))
        req.cleanData.photo = photofilename
        const info = await db.collection("animals").findOneAndUpdate({ _id: new ObjectId(req.body._id) }, { $set: req.cleanData })
        if (info.value.photo) {
            fse.remove(path.join("public", "uploaded-photo", info.value.photo))
        }
        res.send(photofilename)
    } else {
        // if they are not uploading a new photo
        db.collection("animals").findOneAndUpdate({ _id: new ObjectId(req.body._id) }, { $set: req.cleanData })
        res.send(false)
    }
})

function ourCleanUp(req, res, next) {
    if (typeof req.body.name != "string" || req.body.name.length > 50) { req.body.name = "" }
    if (typeof req.body.species != "string" || req.body.species.length > 50) { req.body.species = "" }
    if (typeof req.body._id != "string") { req.body._id = "" }
    req.cleanData = {
        name: sanitizeHTML(req.body.name, { allowedTags: [], allowedAttributes: {} }).trim(),
        species: sanitizeHTML(req.body.species, { allowedTags: [], allowedAttributes: {} }).trim()
    };
    next()

}
async function start() {
    try {
        const client = new MongoClient("mongodb://root:root@localhost:27017/mernApp?authSource=admin");
        await client.connect();
        db = client.db();
        console.log("✅ Connected to MongoDB");
        app.listen(3000, () => console.log("🚀 Server running on http://localhost:3000"));
    } catch (err) {
        console.error("❌ Failed to connect to MongoDB:", err);
        process.exit(1);
    }
}

start();
app.listen(3000);   