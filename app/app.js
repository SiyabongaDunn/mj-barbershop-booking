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

// TODO 1: Loop through haircuts and create a card for each one
// Hint: create a div, put name + minutes + price inside it, add it to #haircut-list
// function renderHaircuts() {
//   ...
// }

// TODO 2: When a card is clicked, save it to selectedHaircut
// Hint: addEventListener('click') on the card
// And add a class like "selected" so the user can see which one they picked

// TODO 3: Call renderHaircuts() when the page loads

// TODO 4: Next button - if selectedHaircut is still null, show an alert "Please choose a haircut"
// If it is chosen, go to Step 2 (for now, just console.log(selectedHaircut))