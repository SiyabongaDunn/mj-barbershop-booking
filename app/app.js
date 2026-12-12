// Data - this part is complete
const haircuts = [
  { id: "brush-fade", name: "Brush Fade / Taper Fade", minutes: 40, price: 70, image: "images/brush-fade.jpg" },
  { id: "scissor-cut", name: "Scissor Cut / All-over Clipper", minutes: 25, price: 40, image: "images/scissor-cut.jpg" },
  { id: "kids-cut", name: "Kids Cut (under 12)", minutes: 25, price: 50, image: "images/kids-cut.jpg" },
  { id: "line-up", name: "Line-up / Shape-up Only", minutes: 15, price: 30, image: "images/line-up.jpg" },
  { id: "haircut-beard", name: "Haircut + Beard Trim", minutes: 50, price: 100, image: "images/haircut-beard.jpg" },
  { id: "beard-only", name: "Beard Trim Only", minutes: 15, price: 30, image: "images/beard-only.jpg" },
];

function getDuration(haircutId) {
  return haircuts.find(h => h.id === haircutId).minutes;
}

let bookings = JSON.parse(localStorage.getItem("mj_bookings") || "[]");

function isSlotBlocked(date, slotTime, selectedHaircutId) {
  const slotStart = toMinutes(slotTime);
  const slotEnd = slotStart + getDuration(selectedHaircutId);

  return bookings
    .filter(b => b.date === date && b.status !== "done")
    .some(b => {
      const bStart = toMinutes(b.start);
      const bEnd = bStart + getDuration(b.haircutId);
      return slotStart < bEnd && slotEnd > bStart;
    });
}

const times = [
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30"
];

let selectedHaircut = null;
let selectedDate = null;
let selectedTime = null;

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
        updateSummary();


});
});

const dateList = document.getElementById("date-list");
const todayDate = new Date();

for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(todayDate.getDate() + i);
    const dateStr = date.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });
    const card = document.createElement('div');
    card.className = 'date-card';
    card.innerHTML = `<h3>${dateStr}</h3>`;

    card.addEventListener('click', () => {
        selectedDate = dateStr;
        document.querySelectorAll('.date-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        updateSummary();
    });
    dateList.appendChild(card);
}

const timeList = document.getElementById("time-list");
times.forEach(time => {
    const card = document.createElement('div');
    card.className = 'time-card';
    card.innerHTML = `<h3>${time}</h3>`;

    card.addEventListener('click', () => {
        selectedTime = time;
        document.querySelectorAll('.time-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        updateSummary();
    });
    timeList.appendChild(card);

});



function updateSummary() {
    document.getElementById('summary-haircut').textContent = selectedHaircut ? selectedHaircut.name : '';
    document.getElementById('summary-price').textContent = selectedHaircut ? 'R' + selectedHaircut.price : '';
    document.getElementById('summary-date').textContent = selectedDate ? selectedDate : '';
    document.getElementById('summary-time').textContent = selectedTime ? selectedTime : '';
}
//functionality for the next button on the first step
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
//functionality for the back button on the first step
const backButton = document.getElementById('back-btn');
backButton.addEventListener('click', () => {
    document.getElementById('step-2').style.display = 'none';
    document.getElementById('step-1').style.display = 'block';
});
//functionality for the next button on the second step
const nextButton2 = document.getElementById('next-btn-2');
nextButton2.addEventListener('click', () => {
    if (selectedDate === null) {
        alert("Please choose a date");
    } else {
        document.getElementById('step-2').style.display = 'none';
        document.getElementById('step-3').style.display = 'block';
    }
});
//functionality for the back button on the second step
const backButton2 = document.getElementById('back-btn-2');  
backButton2.addEventListener('click', () => {
    document.getElementById('step-3').style.display = 'none';
    document.getElementById('step-2').style.display = 'block';
});
