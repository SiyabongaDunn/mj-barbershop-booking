// One haircut = name, duration in minutes, price in Rand
const haircuts = [
  { name: "Brush fade / Taper fade", duration: 40, price: 70 },
    { name: "Skin fade", duration: 40, price: 80 },
    { name: "Undercut", duration: 30, price: 60 },
    { name: "Bald fade", duration: 35, price: 70 },
    { name: "Line up", duration: 20, price: 40 },
    { name: "Beard trim", duration: 15, price: 30 }
];

const listEl = document.getElementById("haircut-list");
//looks for a div with the id of haircut-list in the html file and stores it in a variable called listEl

haircuts.forEach((cut) => {
  const card = document.createElement("button");
  card.className = "haircut-card";
  card.textContent = `${cut.name} — ${cut.duration} min — R${cut.price}`;

  card.addEventListener("click", () => {
    // Remove highlight from all cards, add it to this one
    document.querySelectorAll(".haircut-card").forEach(c => c.classList.remove("selected"));
    card.classList.add("selected");

    // Remember which one was picked
    console.log("Picked:", cut.name, cut.duration, cut.price);
  });

  listEl.appendChild(card);
});