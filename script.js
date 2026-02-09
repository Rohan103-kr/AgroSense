// AgroSenseAI - Smart Irrigation Logic

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("farmForm");
  const resultsSection = document.getElementById("resultsSection");

  const waterRequirementEl = document.getElementById("waterRequirement");
  const scheduleBody = document.getElementById("scheduleBody");
  const cropRecommendationEl = document.getElementById("cropRecommendation");
  const weeklyAdvisoryEl = document.getElementById("weeklyAdvisory");
  const hardwareDetailsEl = document.getElementById("hardwareDetails");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const cropType = document.getElementById("cropType").value;
    const soilType = document.getElementById("soilType").value;
    const farmArea = parseFloat(document.getElementById("farmArea").value);
    const season = document.getElementById("season").value;
    const temperature = parseFloat(document.getElementById("temperature").value);

    if (!cropType || !soilType || !farmArea || !season || isNaN(temperature)) {
      alert("Please fill all details correctly.");
      return;
    }

    // 1. Calculate daily water requirement
    const dailyWater = calculateDailyWater(cropType, soilType, farmArea, season, temperature);

    // 2. Generate 7-day irrigation schedule
    const schedule = generateSchedule(dailyWater, season, temperature);

    // 3. Get crop recommendation text
    const cropReco = getCropRecommendation(cropType, soilType, season);

    // 4. Get weekly advisory
    const advisory = getWeeklyAdvisory(season, temperature);

    // 5. Hardware suggestion list
    const hardwareList = getHardwareRecommendations(farmArea, season);

    // === Update UI ===
    updateWaterRequirementUI(dailyWater);
    updateScheduleUI(schedule);
    cropRecommendationEl.textContent = cropReco;
    weeklyAdvisoryEl.textContent = advisory;
    updateHardwareUI(hardwareList);

    // Show the result card
    resultsSection.classList.add("active");
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // ---------- LOGIC FUNCTIONS ---------- //

  // Base water requirement (approximate) in Liters per acre per day
  const cropBaseWater = {
    rice: 6500,
    wheat: 4500,
    corn: 5000,
    cotton: 5200,
    sugarcane: 8000,
    tomato: 4000,
    potato: 3800
  };

  // Soil multiplier (how fast water drains / holds)
  const soilFactor = {
    clay: 0.9,   // holds water longer
    loamy: 1.0,
    silt: 0.95,
    sandy: 1.2   // drains quickly, needs more
  };

  // Season factor
  const seasonFactor = {
    summer: 1.2,
    winter: 0.9,
    monsoon: 0.8
  };

  function calculateDailyWater(crop, soil, area, season, temp) {
    const base = cropBaseWater[crop] || 4500;
    const soilMul = soilFactor[soil] || 1.0;
    const seasonMul = seasonFactor[season] || 1.0;

    // Temperature adjustment
    // Base around 25°C; hotter => more water, colder => less
    let tempMul = 1.0;
    if (temp >= 32) {
      tempMul = 1.2;
    } else if (temp >= 28) {
      tempMul = 1.1;
    } else if (temp <= 18) {
      tempMul = 0.9;
    }

    const dailyLiters = Math.round(base * area * soilMul * seasonMul * tempMul);
    return dailyLiters;
  }

  function generateSchedule(dailyWater, season, temp) {
    const days = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];

    // Decide number of irrigations per day
    let irrigationsPerDay = 1;
    if (season === "summer") irrigationsPerDay = 2;
    if (temp >= 35) irrigationsPerDay = 3;
    if (season === "monsoon") irrigationsPerDay = 1; // usually less in monsoon

    const timeSlots = {
      1: ["6:00 AM"],
      2: ["6:00 AM", "5:30 PM"],
      3: ["6:00 AM", "1:00 PM", "6:30 PM"]
    };

    const times = timeSlots[irrigationsPerDay] || timeSlots[1];
    const amountPerIrrigation = Math.round(dailyWater / irrigationsPerDay);

    const schedule = [];

    days.forEach((day) => {
      times.forEach((time) => {
        schedule.push({
          day,
          time,
          amount: amountPerIrrigation
        });
      });
    });

    return schedule;
  }

  function getCropRecommendation(crop, soil, season) {
    const messages = {
      rice:
        "Maintain standing water at 2–3 cm and avoid deep flooding. Prefer level fields for uniform water distribution.",
      wheat:
        "Irrigate at critical stages like crown root initiation and heading. Avoid waterlogging, especially in clay soils.",
      corn:
        "Focus on adequate moisture at tasseling and silking stages. Use mulching in sandy soils to reduce evaporation.",
      cotton:
        "Maintain moderate soil moisture; avoid over-irrigation to reduce vegetative growth and pest attacks.",
      sugarcane:
        "Provide frequent, light irrigations. Drip or furrow systems help in reducing water loss.",
      tomato:
        "Keep soil evenly moist, not soggy, to prevent cracking and blossom-end rot. Drip irrigation is ideal.",
      potato:
        "Maintain uniform moisture during tuber formation. Avoid water stress and waterlogging both."
    };

    let baseMsg = messages[crop] || "Maintain optimum soil moisture and avoid both drought stress and waterlogging.";

    let soilNote = "";
    if (soil === "sandy") {
      soilNote = " Sandy soil drains fast, so prefer more frequent, lighter irrigations.";
    } else if (soil === "clay") {
      soilNote = " Clay soil holds water longer, so allow a bit more time between irrigations.";
    } else if (soil === "loamy") {
      soilNote = " Loamy soil is ideal; maintain moderate, regular irrigations.";
    }

    let seasonNote = "";
    if (season === "summer") {
      seasonNote = " In summer, irrigate during early morning or evening to minimize evaporation loss.";
    } else if (season === "winter") {
      seasonNote = " In winter, avoid late-evening irrigation to reduce chances of frost damage.";
    } else if (season === "monsoon") {
      seasonNote = " In monsoon, use drainage channels and avoid irrigation before expected heavy rainfall.";

    }

    return baseMsg + soilNote + seasonNote;
  }

  function getWeeklyAdvisory(season, temp) {
    let msg =
      "Monitor soil moisture daily using a simple finger test or soil moisture sensor. " +
      "Check for any signs of stress on leaves (curling, yellowing, wilting) and adjust irrigation accordingly. ";

    if (season === "summer") {
      msg +=
        "In summer, expect higher evaporation; consider mulching with straw or crop residues to conserve moisture. ";
    } else if (season === "monsoon") {
      msg +=
        "In monsoon, prioritize good drainage and check fields after every heavy rainfall to prevent waterlogging. ";
    } else if (season === "winter") {
      msg +=
        "In winter, schedule irrigation during mid-day when temperatures are relatively higher to avoid chilling injury. ";
    }

    if (temp >= 35) {
      msg +=
        "Current temperature is quite high, so keep a close watch on top-soil drying and increase frequency if needed.";
    } else if (temp <= 15) {
      msg +=
        "Temperature is low, so crop water use will be less; avoid over-irrigation to prevent fungal diseases.";
    }

    return msg;
  }

  function getHardwareRecommendations(area, season) {
    const list = [];

    // Basic assumption for pumps and drip sets
    if (area <= 1) {
      list.push("Small drip irrigation kit suitable for up to 1 acre.");
      list.push("0.5–1.0 HP pump set (depending on water source depth).");
    } else if (area <= 5) {
      list.push("Complete drip irrigation system with mainline and laterals for 2–5 acres.");
      list.push("1.0–2.0 HP pump set with proper filtration unit.");
    } else {
      list.push("Zoned drip or sprinkler system for more than 5 acres.");
      list.push("2.0 HP or higher capacity pump with sand and screen filters.");
    }

    list.push("2–4 soil moisture sensors placed in different parts of the field.");
    list.push("Water flow meter to track exact usage and improve efficiency.");

    if (season === "monsoon") {
      list.push("Surface drainage channels or pipes to safely remove excess rainwater.");
    } else if (season === "summer") {
      list.push("Mulching material (straw, plastic, or organic mulch) to reduce evaporation.");
    }

    return list;
  }

  // ---------- UI UPDATE FUNCTIONS ---------- //

  function updateWaterRequirementUI(dailyWater) {
    const formatted = dailyWater.toLocaleString("en-IN");
    waterRequirementEl.textContent = `${formatted} Liters/day`;
  }

  function updateScheduleUI(schedule) {
    scheduleBody.innerHTML = "";

    schedule.forEach((entry, index) => {
      const tr = document.createElement("tr");

      const dayTd = document.createElement("td");
      dayTd.textContent = entry.day;

      const timeTd = document.createElement("td");
      timeTd.textContent = entry.time;

      const amountTd = document.createElement("td");
      amountTd.textContent = `${entry.amount.toLocaleString("en-IN")} L`;

      // Slight delay to sync with CSS animation (optional)
      tr.style.animationDelay = `${0.05 * index}s`;

      tr.appendChild(dayTd);
      tr.appendChild(timeTd);
      tr.appendChild(amountTd);

      scheduleBody.appendChild(tr);
    });
  }

  function updateHardwareUI(hardwareList) {
    hardwareDetailsEl.innerHTML = "";
    hardwareList.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      hardwareDetailsEl.appendChild(li);
    });
  }
});
