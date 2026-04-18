// Base URL for the public brewery API.
const API_BASE = 'https://api.openbrewerydb.org/v1/breweries';

// Form inputs and page elements.
const searchForm = document.getElementById('searchForm');
const stateInput = document.getElementById('stateInput');
const cityInput = document.getElementById('cityInput');
const typeInput = document.getElementById('typeInput');
const limitInput = document.getElementById('limitInput');

// Result display elements.
const resultsGrid = document.getElementById('resultsGrid');
const statusMessage = document.getElementById('statusMessage');
const countStat = document.getElementById('countStat');
const typeStat = document.getElementById('typeStat');
const locationStat = document.getElementById('locationStat');
const summaryText = document.getElementById('summaryText');
const breweryCardTemplate = document.getElementById('breweryCardTemplate');

// Helper function to update the status pill text.
function setStatus(message) {
  statusMessage.textContent = message;
}

// Build the API query string from the form values.
function buildQueryUrl() {
  const params = new URLSearchParams();

  // Add a state filter if the user entered one.
  if (stateInput.value.trim()) {
    params.set('by_state', stateInput.value.trim());
  }

  // Add a city filter if the user entered one.
  if (cityInput.value.trim()) {
    params.set('by_city', cityInput.value.trim());
  }

  // Add a brewery type filter if one is selected.
  if (typeInput.value) {
    params.set('by_type', typeInput.value);
  }

  // Limit the number of returned results.
  params.set('per_page', limitInput.value);

  // Sort results by name for cleaner display.
  params.set('sort', 'name:asc');

  // Return the full request URL.
  return `${API_BASE}?${params.toString()}`;
}

// Figure out the most common brewery type in the current results.
function getMostCommonType(items) {
  const counts = {};

  items.forEach((item) => {
    const type = item.brewery_type || 'unknown';
    counts[type] = (counts[type] || 0) + 1;
  });

  const sortedTypes = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return sortedTypes[0]?.[0] || '—';
}

// Update the summary cards under the search form.
function updateSummary(items) {
  countStat.textContent = items.length;
  typeStat.textContent = getMostCommonType(items);

  // Show a single location label if possible.
  if (cityInput.value.trim()) {
    locationStat.textContent = cityInput.value.trim();
  } else if (stateInput.value.trim()) {
    locationStat.textContent = stateInput.value.trim();
  } else {
    locationStat.textContent = 'Mixed';
  }

  // Update the summary sentence.
  if (items.length > 0) {
    summaryText.textContent = `Showing ${items.length} live result${items.length === 1 ? '' : 's'} from the brewery API.`;
  } else {
    summaryText.textContent = 'No breweries matched this search.';
  }
}

// Create a Google Maps search URL for a brewery.
function createMapUrl(brewery) {
  const locationText = [
    brewery.name,
    brewery.city,
    brewery.state_province,
    brewery.country
  ]
    .filter(Boolean)
    .join(', ');

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText)}`;
}

// Display the returned API data as cards.
function renderBreweries(items) {
  // Clear old results first.
  resultsGrid.innerHTML = '';

  // Show a message when nothing is returned.
  if (!items.length) {
    resultsGrid.innerHTML = `
      <article class="brewery-card">
        <h3>No results found</h3>
        <p class="brewery-address">Try a different state, city, or brewery type.</p>
      </article>
    `;
    return;
  }

  // Loop through each brewery and create a card.
  items.forEach((brewery, index) => {
    const fragment = breweryCardTemplate.content.cloneNode(true);

    fragment.querySelector('.brewery-type').textContent = brewery.brewery_type || 'unknown';
    fragment.querySelector('.brewery-country').textContent = brewery.country || 'Unknown country';
    fragment.querySelector('.brewery-name').textContent = brewery.name || 'Unnamed brewery';
    fragment.querySelector('.brewery-location').textContent = [brewery.city, brewery.state_province]
      .filter(Boolean)
      .join(', ') || 'Location unavailable';
    fragment.querySelector('.brewery-address').textContent = brewery.address_1 || 'No street address listed';

    const websiteLink = fragment.querySelector('.website-link');
    const mapLink = fragment.querySelector('.map-link');

    // Set the website link only if the API provides one.
    if (brewery.website_url) {
      websiteLink.href = brewery.website_url;
    } else {
      websiteLink.removeAttribute('href');
      websiteLink.textContent = 'No website';
      websiteLink.style.pointerEvents = 'none';
      websiteLink.style.opacity = '0.45';
    }

    // Always provide a map search link.
    mapLink.href = createMapUrl(brewery);

    // Append the card to the grid.
    resultsGrid.appendChild(fragment);

    // Animate each result card as it appears.
    anime({
      targets: resultsGrid.children[index],
      translateY: [24, 0],
      opacity: [0, 1],
      easing: 'easeOutExpo',
      duration: 650,
      delay: index * 70
    });
  });
}

// Fetch brewery data from the API.
async function loadBreweries() {
  setStatus('Loading');

  // Show a temporary loading card.
  resultsGrid.innerHTML = `
    <article class="brewery-card">
      <h3>Loading breweries...</h3>
      <p class="brewery-address">Pulling live data from the API now.</p>
    </article>
  `;

  try {
    // Request the data from the public API.
    const response = await fetch(buildQueryUrl());

    // Throw an error if the request fails.
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    // Convert the response into JSON.
    const breweries = await response.json();

    // Update the interface with the new data.
    renderBreweries(breweries);
    updateSummary(breweries);
    setStatus(breweries.length ? 'Loaded' : 'No matches');
  } catch (error) {
    console.error(error);

    // Show an error message if the API request fails.
    resultsGrid.innerHTML = `
      <article class="brewery-card">
        <h3>Could not load the API data</h3>
        <p class="brewery-address">Check your internet connection or try again later.</p>
      </article>
    `;

    updateSummary([]);
    setStatus('Error');
  }
}

// Handle the search form submission.
searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadBreweries();
});

// =========================
// ANIME.JS LOOP ANIMATIONS
// =========================

// Rotate the first ring forever.
anime({
  targets: '.ring-one',
  rotate: '1turn',
  duration: 6000,
  easing: 'linear',
  loop: true
});

// Rotate the second ring forever in the opposite direction.
anime({
  targets: '.ring-two',
  rotate: '-1turn',
  duration: 9000,
  easing: 'linear',
  loop: true
});

// Make the beer glass bounce up and down forever.
anime({
  targets: '#beerGlass',
  translateY: [0, -12],
  direction: 'alternate',
  easing: 'easeInOutSine',
  duration: 1400,
  loop: true
});

// Make the foam gently pulse forever.
anime({
  targets: '.foam',
  scale: [1, 1.05],
  direction: 'alternate',
  easing: 'easeInOutSine',
  duration: 1600,
  loop: true
});

// Animate bubble one rising forever.
anime({
  targets: '.bubble-one',
  translateY: [0, -110],
  opacity: [0.25, 0.95, 0.15],
  easing: 'easeInOutSine',
  duration: 1700,
  loop: true
});

// Animate bubble two rising forever with a delay.
anime({
  targets: '.bubble-two',
  translateY: [0, -135],
  opacity: [0.2, 0.95, 0.1],
  easing: 'easeInOutSine',
  duration: 2100,
  delay: 250,
  loop: true
});

// Animate bubble three rising forever with a different timing.
anime({
  targets: '.bubble-three',
  translateY: [0, -125],
  opacity: [0.2, 0.9, 0.12],
  easing: 'easeInOutSine',
  duration: 1900,
  delay: 500,
  loop: true
});

// Load initial data when the page first opens.
loadBreweries();
