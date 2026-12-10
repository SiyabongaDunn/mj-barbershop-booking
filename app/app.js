// Data - this part is complete
const haircuts = [
  { name: "Brush Fade / Taper Fade", minutes: 40, price: 70 },
  { name: "Skin Fade", minutes: 40, price: 80 },
  { name: "Undercut", minutes: 30, price: 60 },
  { name: "Bald Fade", minutes: 35, price: 70 },
  { name: "Line Up", minutes: 20, price: 40 },
  { name: "Beard Trim", minutes: 15, price: 30 },
];

let selectedHaircut = null;

const haircutList = document.getElementById("haircut-list");

haircuts.forEach(cut => { 
    const card = document.createElement('div');
    card.className = 'haircut-card';
    card.innerHTML = `
        <h3>${cut.name}</h3>
        <p>Duration: ${cut.minutes} minutes</p>
        <p>Price: R${cut.price}</p>
    `;
    haircutList.appendChild(card);

    card.addEventListener('click', () => {
          //save the clicked haircut
          //remove "selected" from all cards
          //add "selected" to THIS card only
        selectedHaircut=cut;
        document.querySelectorAll('.haircut-card').forEach(c=> c.classList.remove('selected'));
        card.classList.add('selected')


});
});
//functionality for the next button
const nextButton = document.getElementById('next-btn');
nextButton.addEventListener('click', () => {
    if (selectedHaircut === null) {
        alert("Please choose a haircut");
    } else {

        document.getElementById('step-1').style.display = 'none';
        document.getElementById('step-2').style.display = 'block';
        console.log(selectedHaircut);
    }
});

