// Header section
// logic for the history button
const history = document.querySelector('.history');

const showPreviousSearchItems = () => {
    history.addEventListener('click', () => {

        console.log('history clicked');
    });
    console.log('active after at least one search');
}
setTimeout(showPreviousSearchItems, 1000);

// Loggic for toggle button
let currentMode = 'audio'; // Default mode

const audioBtn = document.getElementById('audioBtn');
const movieBtn = document.getElementById('movieBtn');

audioBtn.addEventListener('click', () => {
  currentMode = 'audio';
  updateToggleUI();
});

movieBtn.addEventListener('click', () => {
  currentMode = 'movie';
  updateToggleUI();
});

function updateToggleUI() {
  audioBtn.classList.toggle('active', currentMode === 'audio');
  movieBtn.classList.toggle('active', currentMode === 'movie');

  // Optional: update placeholder or section title
  const searchTitle = document.querySelector('.search-input');
  if (searchTitle) {
    searchTitle.placeholder = currentMode === 'audio' ? 'Search for Songs or Artists' : 'Search for Movies or TV Shows';
  }

  // Optional: clear previous results
  const resultsDiv = document.querySelector('.results');
  if (resultsDiv) {
    resultsDiv.innerHTML = `<p>Switched to <strong>${currentMode}</strong> mode. Ready to search!</p>`;
  }
}

// Main section
// logic for the search button
const searchButton = document.querySelector('.search-button');
const searchInput = document.querySelector('.search-input');
const resultsDiv = document.querySelector('.results');
const loader = document.getElementById('loader');

// Debounce function to limit the rate of function calls
// 🧠 Memory cache
const lyricsCache = {};

// ⏱️ Debounce function
function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function displayLyrics(lyrics) {
  if (resultsDiv) {
    resultsDiv.innerText = lyrics;
    resultsDiv.style.display = 'block';
  } else {
    console.log('Element with class "results" not found.');
  }
}
// 🔍 Search Deezer for song metadata
async function searchDeezer(query) {
  const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
  const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(query)}`;
  
  try {
    const response = await fetch(proxyUrl + deezerUrl);
    const data = await response.json();
    return data.data[0]; // Top result
  } catch (error) {
    console.error("Deezer fetch failed:", error);
    return null;
  }
}

// 🎶 Fetch lyrics from Lyrics.ovh
async function fetchLyrics(artist, title) {
  const response = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
  const data = await response.json();
  return data.lyrics;
}

// 🔁 Combined search flow
const getLyricsFromSearch = debounce(async (query) => {
  if (lyricsCache[query]) {
    displayLyrics(lyricsCache[query]);
    console.log("Used cached lyrics for:", query);
    return;
  }

  try {
    const song = await searchDeezer(query);
    if (!song) {
      displayMessage("No song found.");
      return;
    }

    const lyrics = await fetchLyrics(song.artist.name, song.title);
    if (!lyrics || lyrics.includes("No lyrics found")) {
      displayMessage("Lyrics not available.");
    } else {
      lyricsCache[query] = lyrics;
      displayLyrics(lyrics);
    }
  } catch (error) {
    console.error("Error fetching lyrics:", error);
    displayMessage("Something went wrong.");
  }
}, 500); // Debounce delay

// 🎯 Event listeners
searchButton.addEventListener('click', () => {
  const query = searchInput.value.trim();
  if (query) {
    getLyricsFromSearch(query);
  } else {
    displayMessage("Please enter a valid search term.");
  }
});

searchInput.addEventListener('keypress', (event) => {
  if (event.key === 'Enter') {
    const query = searchInput.value.trim();
    if (query) {
      getLyricsFromSearch(query);
    } else {
      displayMessage("Please enter a valid search term.");
    }
  }
});


document.addEventListener("DOMContentLoaded", () => {
  // All DOM-related code goes here
  function showLoader() {
  const loader = document.getElementById("loader");
  if (loader) {
    loader.style.display = "flex";
  }
}

function hideLoader() {
  const loader = document.getElementById("loader");
  if (loader) {
    loader.style.display = "none";
  }
}

});

if (loader) {
  const message = currentMode === 'audio'
    ? 'Searching for tracks...'
    : 'Fetching movie results...';
  loader.querySelector('p').textContent = message;
  loader.style.display = 'flex';
}




// Error message display function if search input is empty
const displayMessage = (message) => {
    resultsDiv.innerHTML = `<p class="message">${message}</p>`;
};
// Search function to fetch data from the backend
const searchFunction = async (query) => {
  // To toggle between audio and movie search
  if (currentMode === 'audio') {
  searchAudio(query);
} else {
  searchMovies(query);
}
  showLoader();
  saveToHistory(query);
  resultsDiv.innerHTML = '';

  try {
    // Step 1: Search Genius for metadata
    const geniusRes = await fetch(`https://genius-song-lyrics1.p.rapidapi.com/search/?q=${encodeURIComponent(query)}`, {
      method: 'GET',
      headers: {
        'X-RapidAPI-Host': 'genius-song-lyrics1.p.rapidapi.com',
        'X-RapidAPI-Key': '5512067ecamshe884998b4839f08p105454jsn2bc2488e79c1'
      }
    });

    const geniusData = await geniusRes.json();
    const topHit = geniusData.hits?.[0]?.result;

    if (!topHit) {
      throw new Error('No matching song found.');
    }

    const artist = topHit.primary_artist.name;
    const title = topHit.title;

    // Step 2: Fetch lyrics from Lyrics.ovh
    const lyricsRes = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
    const lyricsData = await lyricsRes.json();

    // Step 3: Add delay for smoother UX
    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms delay

    // Step 4: Display results

    if (lyricsData.lyrics) {
      resultsDiv.innerHTML = `
        <h2>${title} by ${artist}</h2>
        <pre>${lyricsData.lyrics}</pre>
      `;
    } else {
      resultsDiv.innerHTML = `
        <h2>${title} by ${artist}</h2>
        <p>Lyrics not available.</p>
        <p><a href="${topHit.url}" target="_blank">View on Genius</a></p>
      `;
    }

  } catch (error) {
    console.error('Search error:', error);
    hideLoader();
    resultsDiv.innerHTML = `<p>Could not find lyrics or song info. Try a different query.</p>`;
  }
};

// Smart search Suggestions
// (This feature can be implemented later)


// Building the showSuggestions function


  // Limit to top 5 suggestions
  



    // Click handler to trigger search
    


// Percentage match logic
const getMatchScore = (input, result) => {
  // Simple example using Dice coefficient
  const score = diceCoefficient(input.toLowerCase(), result.toLowerCase());
  return Math.round(score * 100);
};
const diceCoefficient = (a, b) => {
  if (!a.length || !b.length) return 0;
  if (a === b) return 1;

  const bigrams = (str) => {
    const s = str.toLowerCase();
    const v = new Set();
    for (let i = 0; i < s.length - 1; i++) {
      v.add(s.slice(i, i + 2));
    }
    return v;
  };

  const aBigrams = bigrams(a);
  const bBigrams = bigrams(b);
  const intersection = new Set([...aBigrams].filter(x => bBigrams.has(x)));

  return (2.0 * intersection.size) / (aBigrams.size + bBigrams.size);
};

// Search history logic
const saveToHistory = (query) => {
  let history = JSON.parse(localStorage.getItem('searchHistory')) || [];
  if (!history.includes(query)) {
    history.unshift(query);
    if (history.length > 10) history.pop();
    localStorage.setItem('searchHistory', JSON.stringify(history));
  }
};

const historyButton = document.getElementById('historyButton');
const historyList = document.getElementById('historyList');

historyButton.addEventListener('click', () => {
  const isVisible = historyList.style.display === 'block';

  if (isVisible) {
    historyList.style.display = 'none'; // Hide the list
  } else {
    const history = JSON.parse(localStorage.getItem('searchHistory')) || [];
    historyList.innerHTML = ''; // Clear previous list

    if (history.length === 0) {
      historyList.innerHTML = '<li>No search history found.</li>';
    } else {
      history.forEach(query => {
        const li = document.createElement('li');
        li.textContent = query;
        li.style.cursor = 'pointer';
        li.addEventListener('click', () => {
          searchFunction(query);
        });
        historyList.appendChild(li);
      });
    }

    historyList.style.display = 'block'; // Show the list
  }
});

saveToHistory(query);
// calling the search function for testing purposes
// searchFunction('16775'); // Example artist ID for testing

// Function to add Movie/TV shows API

