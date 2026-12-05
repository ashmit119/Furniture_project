"use strict";

(function () {
  const galleryGrid = document.getElementById("gallery-grid");
  const galleryStatus = document.getElementById("gallery-status");
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");

  let piecesState = [];
  let isLoading = false;

  /**
   * Simulates an asynchronous fetch of workshop pieces.
   * Pass ?simulateError=1 in the URL to test the error/retry state.
   * @param {boolean} forceSuccess - When true, bypasses URL error simulation.
   * @returns {Promise<Array<Object>>}
   */
  function fetchWorkshopPieces(forceSuccess) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        const shouldFail = !forceSuccess && window.location.search.indexOf("simulateError=1") !== -1;
        if (shouldFail) {
          reject(new Error("Unable to reach workshop inventory. Please check your connection."));
          return;
        }
        resolve(WORKSHOP_PIECES.slice());
      }, 1500);
    });
  }

  /**
   * Clears all child nodes from an element safely.
   * @param {HTMLElement} element
   */
  function clearElement(element) {
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }

  /**
   * Shows the loading spinner and message in the gallery status region.
   * @param {string} message
   */
  function showGalleryLoading(message) {
    clearElement(galleryStatus);
    const box = document.createElement("div");
    box.className = "status-box status-box--loading";

    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = message;

    box.appendChild(spinner);
    box.appendChild(text);
    galleryStatus.appendChild(box);
  }

  /**
   * Shows an error message with a Retry button in the gallery status region.
   * @param {string} errorMessage
   */
  function showGalleryError(errorMessage) {
    clearElement(galleryStatus);
    const box = document.createElement("div");
    box.className = "status-box status-box--error";

    const text = document.createElement("p");
    text.textContent = errorMessage;

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "btn btn-secondary";
    retryBtn.textContent = "Retry";
    retryBtn.setAttribute("aria-label", "Retry loading workshop gallery");
    retryBtn.addEventListener("click", function () {
      logAnalytics("retry clicked");
      loadGallery(true);
    });

    box.appendChild(text);
    box.appendChild(retryBtn);
    galleryStatus.appendChild(box);
  }

  /**
   * Shows the empty state message when no pieces match.
   */
  function showEmptyState() {
    clearElement(galleryStatus);
    const emptyBox = document.createElement("div");
    emptyBox.className = "empty-state";

    const title = document.createElement("p");
    title.className = "empty-state-title";
    title.textContent = "No data found";

    const hint = document.createElement("p");
    hint.className = "empty-state-hint";
    hint.textContent = "Try a different search or clear the filters";

    emptyBox.appendChild(title);
    emptyBox.appendChild(hint);
    galleryStatus.appendChild(emptyBox);
  }

  /**
   * Creates a single <article> card element for a furniture piece.
   * @param {Object} piece
   * @returns {HTMLElement}
   */
  function createPieceCard(piece) {
    const article = document.createElement("article");
    article.className = "card";

    const header = document.createElement("div");
    header.className = "card-header";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = piece.name;

    const status = document.createElement("span");
    status.className = "card-status";
    status.textContent = piece.status;

    header.appendChild(title);
    header.appendChild(status);

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const categorySpan = document.createElement("span");
    categorySpan.textContent = "Category: " + piece.category;

    const woodSpan = document.createElement("span");
    woodSpan.textContent = "Wood: " + piece.woodType;

    meta.appendChild(categorySpan);
    meta.appendChild(woodSpan);

    const desc = document.createElement("p");
    desc.className = "card-description";
    desc.textContent = piece.description;

    article.appendChild(header);
    article.appendChild(meta);
    article.appendChild(desc);

    return article;
  }

  /**
   * Renders the filtered list of furniture pieces into the gallery grid.
   */
  function renderGallery() {
    if (isLoading) {
      return;
    }

    const query = sanitizeInput(searchInput.value).toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filtered = piecesState.filter(function (piece) {
      const matchesCategory = selectedCategory === "all" || piece.category === selectedCategory;
      const searchableText = (
        piece.name + " " + piece.category + " " + piece.woodType + " " + piece.status + " " + piece.description
      ).toLowerCase();
      const matchesQuery = query === "" || searchableText.indexOf(query) !== -1;
      return matchesCategory && matchesQuery;
    });

    clearElement(galleryGrid);
    clearElement(galleryStatus);

    if (filtered.length === 0) {
      showEmptyState();
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach(function (piece) {
      fragment.appendChild(createPieceCard(piece));
    });
    galleryGrid.appendChild(fragment);
  }

  /**
   * Loads workshop pieces asynchronously and updates the UI.
   * @param {boolean} forceSuccess
   */
  function loadGallery(forceSuccess) {
    isLoading = true;
    clearElement(galleryGrid);
    showGalleryLoading("Loading gallery...");

    fetchWorkshopPieces(forceSuccess)
      .then(function (data) {
        isLoading = false;
        piecesState = data;
        renderGallery();
      })
      .catch(function (error) {
        isLoading = false;
        showGalleryError(error.message);
      });
  }

  searchInput.addEventListener("input", function () {
    renderGallery();
    logAnalytics("search performed");
  });

  categoryFilter.addEventListener("change", function () {
    renderGallery();
    logAnalytics("filter applied");
  });

  loadGallery(false);
})();
