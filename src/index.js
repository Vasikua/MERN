import axios from "axios";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import AnimalCard from "./components/AnimalCard";
import CreateNewForm from "./components/CreateNewForm";

const App = () => {
    const [animals, setAnimals] = useState([]);

    useEffect(() => {
        async function fetchAnimals() {
            try {
                const response = await axios.get("/api/animals");
                setAnimals(response.data);
            } catch (error) {
                console.error("Error fetching animals:", error);
            }

        }
        fetchAnimals();
    }, []);


    return (
        <div className="container"  >
            <p> <a href="/">&laquo; Back to public </a> </p>
            < CreateNewForm setAnimals={setAnimals} />

            <div className="animal-grid">
                {animals.map(animal => (

                    <AnimalCard
                        key={animal._id}
                        id={animal._id}
                        name={animal.name}
                        species={animal.species}
                        photo={animal.photo}
                        setAnimals={setAnimals}
                    />

                ))}

            </div>
        </div>)
};

const root = createRoot(document.getElementById("app"));
root.render(<App />);   