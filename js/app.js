"use strict";

(function () {
  const galleryGrid = document.getElementById("gallery-grid");
  const galleryStatus = document.getElementById("gallery-status");
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
  const inquiryForm = document.getElementById("inquiry-form");
  const nameInput = document.getElementById("inquiry-name");
  const emailInput = document.getElementById("inquiry-email");
  const inquiryCategorySelect = document.getElementById("inquiry-category");
  const messageInput = document.getElementById("inquiry-message");
  const submitBtn = document.getElementById("submit-btn");
  const formStatus = document.getElementById("form-status");

  let piecesState = [];
  const inquiriesState = [];
  let isLoading = false;
  let isSubmitting = false;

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

  /**
   * Sets or clears the validation error state for a single form field.
   * @param {HTMLElement} field
   * @param {string} errorMessage
   */
  function setFieldError(field, errorMessage) {
    const errorId = field.getAttribute("aria-describedby");
    const errorEl = errorId ? document.getElementById(errorId) : null;

    if (errorMessage) {
      field.setAttribute("aria-invalid", "true");
      field.classList.add("is-invalid");
      if (errorEl) {
        errorEl.textContent = errorMessage;
      }
    } else {
      field.removeAttribute("aria-invalid");
      field.classList.remove("is-invalid");
      if (errorEl) {
        errorEl.textContent = "";
      }
    }
  }

  /**
   * Validates all inquiry form fields.
   * @returns {HTMLElement|null} The first invalid field, or null if all are valid.
   */
  function validateInquiryForm() {
    let firstInvalid = null;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const nameVal = nameInput.value.trim();
    if (nameVal === "") {
      setFieldError(nameInput, "Please enter a staff or client name.");
      if (!firstInvalid) {
        firstInvalid = nameInput;
      }
    } else {
      setFieldError(nameInput, "");
    }

    const emailVal = emailInput.value.trim();
    if (emailVal === "") {
      setFieldError(emailInput, "Please enter a contact email address.");
      if (!firstInvalid) {
        firstInvalid = emailInput;
      }
    } else if (!emailPattern.test(emailVal)) {
      setFieldError(emailInput, "Please enter a valid email address (e.g. name@workshop.com).");
      if (!firstInvalid) {
        firstInvalid = emailInput;
      }
    } else {
      setFieldError(emailInput, "");
    }

    const categoryVal = inquiryCategorySelect.value;
    if (categoryVal === "") {
      setFieldError(inquiryCategorySelect, "Please select a furniture category.");
      if (!firstInvalid) {
        firstInvalid = inquiryCategorySelect;
      }
    } else {
      setFieldError(inquiryCategorySelect, "");
    }

    const messageVal = messageInput.value.trim();
    if (messageVal === "") {
      setFieldError(messageInput, "Please enter build notes or specifications.");
      if (!firstInvalid) {
        firstInvalid = messageInput;
      }
    } else if (messageVal.length < 10) {
      setFieldError(messageInput, "Notes must be at least 10 characters long.");
      if (!firstInvalid) {
        firstInvalid = messageInput;
      }
    } else {
      setFieldError(messageInput, "");
    }

    return firstInvalid;
  }

  /**
   * Shows a loading spinner in the form status region.
   * @param {string} message
   */
  function showFormLoading(message) {
    clearElement(formStatus);
    const box = document.createElement("div");
    box.className = "status-box status-box--loading";

    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = message;

    box.appendChild(spinner);
    box.appendChild(text);
    formStatus.appendChild(box);
  }

  /**
   * Shows a success message in the form status region.
   * @param {string} message
   */
  function showFormSuccess(message) {
    clearElement(formStatus);
    const box = document.createElement("div");
    box.className = "status-box status-box--success";

    const text = document.createElement("p");
    text.textContent = message;

    box.appendChild(text);
    formStatus.appendChild(box);
  }

  /**
   * Simulates an asynchronous form submission.
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  function submitInquiryAsync(payload) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve(payload);
      }, 1500);
    });
  }

  inquiryForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    clearElement(formStatus);
    const firstInvalid = validateInquiryForm();
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const sanitizedPayload = {
      name: sanitizeInput(nameInput.value),
      email: sanitizeInput(emailInput.value),
      category: sanitizeInput(inquiryCategorySelect.value),
      message: sanitizeInput(messageInput.value)
    };

    isSubmitting = true;
    submitBtn.disabled = true;
    showFormLoading("Submitting inquiry...");

    submitInquiryAsync(sanitizedPayload).then(function (savedItem) {
      isSubmitting = false;
      submitBtn.disabled = false;
      inquiriesState.push(savedItem);
      inquiryForm.reset();
      showFormSuccess("Inquiry submitted successfully for " + savedItem.name + ".");
      logAnalytics("successful form submission");
    });
  });

  [nameInput, emailInput, inquiryCategorySelect, messageInput].forEach(function (field) {
    field.addEventListener("input", function () {
      if (field.getAttribute("aria-invalid") === "true") {
        setFieldError(field, "");
      }
    });
  });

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
