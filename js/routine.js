// Estructura de la rutina con lista de ejercicios interactivos
const routine = [
    {
        section: "Calentamiento",
        title: "Entrada en Calor",
        subphases: [
            {
                name: "Entrada en calor",
                duration: 0, // Se calcula dinámicamente según los ejercicios
                desc: "Movilidad y activación muscular inicial.",
                exercises: [
                    { name: "Trote suave", duration: 45, completed: false },
                    { name: "Rodillas a la panza y talones a los glúteos", duration: 45, completed: false },
                    { name: "Brazos hacia arriba y en círculos", duration: 45, completed: false },
                    { name: "Combinados", duration: 45, completed: false }
                ]
            },
            {
                name: "Aumento intensidad",
                duration: 180,
                desc: "Pilladita tradicional<br>Cada pillado:<br>  - Caída ukemi<br>  - Pecho al piso y salto<br>",
                exercises: []
            }
        ]
    },
    {
        section: "Técnica y Acondicionamiento",
        title: "Animal & BJJ Movements",
        subphases: [
            { name: "Animal Movements", duration: 4 * 60, desc: "Oso <br>Cangrejo <br>Rana <br>Gorila ", exercises: [] },
            { name: "BJJ Movements", duration: 5 * 60, desc: "Entrada de pierna<br>Fuga de cadera <br>Parada técnica <br>Aproximación y distancia de guardia <br>Sprawl <br>", exercises: [] },
            { name: "Movilidad", duration: 5 * 60, desc: "Rodadas frontal y hacia atrás<br>Rodadas laterales<br>", exercises: [] },
            { name: "Estabilidad y Fuerza", duration: 5, desc: "Planchas interactivas en parejas y sentadillas con autocontrol.", exercises: [] }
        ]
    },
    {
        section: "Lucha",
        title: "Combate Situacional y Libre",
        subphases: [
            { name: "Ajedrez", duration: 0, desc: "Luchas de 1 movimiento.", exercises: [] },
            { name: "Lucha Situacional", duration: 0, desc: "3 rondas de 2 min: Pasar guardia vs. Defender guardia.", exercises: [] },
            { name: "Lucha Libre y Cierre", duration: 0, desc: "2 rondas de 2.5 min de lucha libre + 1 min de vuelta a la calma y saludo.", exercises: [] }
        ]
    }
];
