// State Management
let releaseNotes = [];
let filteredNotes = [];
let selectedItem = null;
let activeFilter = 'all';
let searchQuery = '';
let activeTags = ['#BigQuery', '#GoogleCloud'];
let includeUrl = true;

// DOM Elements
let refreshBtn, exportCsvBtn, cacheIndicator, searchInput, filterPillsContainer, timelineFeed, feedLoader, feedEmpty;
let builderEmpty, builderForm, tweetTextarea, counterProgress, charCountNum, btnShareTwitter, btnPostSimulated;
let simulatedFeedList, toggleUrl;


// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    cacheDOM();
    bindEvents();
    fetchReleaseNotes(false);
});

// Cache DOM Elements
function cacheDOM() {
    refreshBtn = document.getElementById('refresh-btn');
    exportCsvBtn = document.getElementById('export-csv-btn');
    cacheIndicator = document.getElementById('cache-indicator');
    searchInput = document.getElementById('search-input');
    filterPillsContainer = document.getElementById('filter-pills-container');
    timelineFeed = document.getElementById('timeline-feed');
    feedLoader = document.getElementById('feed-loader');
    feedEmpty = document.getElementById('feed-empty');
    
    builderEmpty = document.getElementById('builder-empty');
    builderForm = document.getElementById('builder-form');
    tweetTextarea = document.getElementById('tweet-textarea');
    counterProgress = document.getElementById('counter-progress');
    charCountNum = document.getElementById('char-count-num');
    btnShareTwitter = document.getElementById('btn-share-twitter');
    btnPostSimulated = document.getElementById('btn-post-simulated');
    simulatedFeedList = document.getElementById('simulated-feed-list');
    toggleUrl = document.getElementById('toggle-url');
}

// Bind Event Listeners
function bindEvents() {
    // Export to CSV button click
    exportCsvBtn.addEventListener('click', exportToCSV);

    // Refresh button click
    refreshBtn.addEventListener('click', () => {
        const spinner = refreshBtn.querySelector('.spinner-icon');
        spinner.classList.add('spinning');
        refreshBtn.disabled = true;
        fetchReleaseNotes(true);
    });

    // Search input typing
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        filterAndSearch();
    });

    // Filter pills clicks
    filterPillsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('pill')) {
            // Remove active from all pills
            filterPillsContainer.querySelectorAll('.pill').forEach(pill => {
                pill.classList.remove('active');
            });
            // Add active to clicked pill
            e.target.classList.add('active');
            activeFilter = e.target.dataset.filter;
            filterAndSearch();
        }
    });

    // Textarea input event for char counter
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Hashtag choice buttons clicks
    document.querySelectorAll('.tag-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tag = btn.dataset.tag;
            if (btn.classList.contains('active')) {
                btn.classList.remove('active');
                activeTags = activeTags.filter(t => t !== tag);
            } else {
                btn.classList.add('active');
                activeTags.push(tag);
            }
            if (selectedItem) {
                generateTweetText();
            }
        });
    });

    // Toggle URL link checkbox
    toggleUrl.addEventListener('change', (e) => {
        includeUrl = e.target.checked;
        if (selectedItem) {
            generateTweetText();
        }
    });

    // Twitter Share Intent
    btnShareTwitter.addEventListener('click', shareOnTwitter);

    // Simulated Save Post
    btnPostSimulated.addEventListener('click', postSimulated);
}

// Fetch Release Notes
async function fetchReleaseNotes(bypassCache = false) {
    showLoader(true);
    
    try {
        const response = await fetch(`/api/notes?refresh=${bypassCache}`);
        const data = await response.json();
        
        if (data.success) {
            releaseNotes = data.notes;
            
            // Update cache/fresh indicator
            if (data.cached) {
                cacheIndicator.textContent = 'Cached';
                cacheIndicator.style.background = 'rgba(245, 158, 11, 0.1)';
                cacheIndicator.style.color = '#fbbf24';
                cacheIndicator.style.borderColor = 'rgba(245, 158, 11, 0.2)';
            } else {
                cacheIndicator.textContent = 'Fresh';
                cacheIndicator.style.background = 'rgba(16, 185, 129, 0.1)';
                cacheIndicator.style.color = '#34d399';
                cacheIndicator.style.borderColor = 'rgba(16, 185, 129, 0.2)';
            }
            
            filterAndSearch();
            showToast(bypassCache ? "Release notes refreshed successfully!" : "Release notes loaded!");
        } else {
            showError("Failed to fetch release notes: " + data.error);
        }
    } catch (err) {
        showError("An error occurred: " + err.message);
    } finally {
        showLoader(false);
        const spinner = refreshBtn.querySelector('.spinner-icon');
        spinner.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// Show/Hide Loader
function showLoader(show) {
    if (show) {
        feedLoader.classList.remove('hidden');
        timelineFeed.classList.add('hidden');
        feedEmpty.classList.add('hidden');
    } else {
        feedLoader.classList.add('hidden');
    }
}

// Handle Errors
function showError(msg) {
    showToast(msg);
    timelineFeed.classList.add('hidden');
    feedEmpty.classList.remove('hidden');
    feedEmpty.querySelector('h3').textContent = "Connection Error";
    feedEmpty.querySelector('p').textContent = msg;
}

// Filter and Search
function filterAndSearch() {
    filteredNotes = releaseNotes.map(day => {
        // Filter items within the day
        const matchedItems = day.items.filter(item => {
            // Apply category filter
            const matchesCategory = (activeFilter === 'all' || item.type.toLowerCase() === activeFilter.toLowerCase());
            
            // Apply search query filter
            const matchesSearch = !searchQuery || 
                                  item.text.toLowerCase().includes(searchQuery) || 
                                  item.type.toLowerCase().includes(searchQuery) ||
                                  day.date.toLowerCase().includes(searchQuery);
                                  
            return matchesCategory && matchesSearch;
        });
        
        return {
            ...day,
            items: matchedItems
        };
    }).filter(day => day.items.length > 0); // Keep days that have matching items
    
    renderFeed();
}

// Render Timeline Feed
function renderFeed() {
    timelineFeed.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        timelineFeed.classList.add('hidden');
        feedEmpty.classList.remove('hidden');
        return;
    }
    
    timelineFeed.classList.remove('hidden');
    feedEmpty.classList.add('hidden');
    
    filteredNotes.forEach(day => {
        const dayEl = document.createElement('article');
        dayEl.className = 'timeline-day';
        
        // Timeline elements
        const nodeEl = document.createElement('div');
        nodeEl.className = 'timeline-node';
        
        const dateEl = document.createElement('h3');
        dateEl.className = 'timeline-date';
        dateEl.textContent = day.date;
        
        const updatesContainer = document.createElement('div');
        updatesContainer.className = 'day-updates';
        
        day.items.forEach((item, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = 'update-card glass';
            
            // Keep selection visual state on re-render if selected
            if (selectedItem && selectedItem.id === `${day.date}-${index}`) {
                cardEl.classList.add('selected');
            }
            
            // Card structure
            const cardTop = document.createElement('div');
            cardTop.className = 'card-top';
            
            const badge = document.createElement('span');
            badge.className = `badge badge-${item.type.toLowerCase()}`;
            badge.textContent = item.type;
            
            const actionContainer = document.createElement('div');
            actionContainer.className = 'card-actions-wrapper';
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'card-action-icon-btn copy-btn';
            copyBtn.title = 'Copy text to clipboard';
            copyBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
            `;
            
            copyBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                navigator.clipboard.writeText(item.text).then(() => {
                    showToast("Copied text to clipboard!");
                    const origSVG = copyBtn.innerHTML;
                    copyBtn.innerHTML = `
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    `;
                    setTimeout(() => {
                        copyBtn.innerHTML = origSVG;
                    }, 2000);
                }).catch(err => {
                    showToast("Failed to copy: " + err);
                });
            });
            
            const selectHint = document.createElement('span');
            selectHint.className = 'card-select-hint';
            selectHint.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>Select for Tweet</span>
            `;
            
            actionContainer.appendChild(copyBtn);
            actionContainer.appendChild(selectHint);
            
            cardTop.appendChild(badge);
            cardTop.appendChild(actionContainer);
            
            const cardBody = document.createElement('div');
            cardBody.className = 'card-body';
            cardBody.innerHTML = item.html;
            
            cardEl.appendChild(cardTop);
            cardEl.appendChild(cardBody);
            
            // Add click listener to card
            cardEl.addEventListener('click', () => {
                // Remove selected class from all update cards
                document.querySelectorAll('.update-card').forEach(card => {
                    card.classList.remove('selected');
                });
                
                // Add selected class to current card
                cardEl.classList.add('selected');
                
                // Set state
                selectedItem = {
                    id: `${day.date}-${index}`,
                    date: day.date,
                    link: day.link,
                    type: item.type,
                    text: item.text
                };
                
                // Enable composer
                builderEmpty.classList.add('hidden');
                builderForm.classList.remove('hidden');
                
                generateTweetText();
                
                // Scroll composer into view on mobile
                if (window.innerWidth <= 1024) {
                    builderForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
            
            updatesContainer.appendChild(cardEl);
        });
        
        dayEl.appendChild(nodeEl);
        dayEl.appendChild(dateEl);
        dayEl.appendChild(updatesContainer);
        
        timelineFeed.appendChild(dayEl);
    });
}

// Generate Tweet Text
function generateTweetText() {
    if (!selectedItem) return;
    
    const maxTextLen = 150; // Truncation length for release notes text in tweet
    let textBody = selectedItem.text;
    
    if (textBody.length > maxTextLen) {
        textBody = textBody.substring(0, maxTextLen) + '...';
    }
    
    // Construct tweet: Prefix + Body + Link + Tags
    const prefix = `🚀 BigQuery [${selectedItem.type}] update (${selectedItem.date}): `;
    const tagsPart = activeTags.length > 0 ? '\n\n' + activeTags.join(' ') : '';
    const linkPart = includeUrl && selectedItem.link ? '\n\n' + selectedItem.link : '';
    
    const draftedText = `${prefix}${textBody}${linkPart}${tagsPart}`;
    
    tweetTextarea.value = draftedText;
    updateCharCounter();
}

// Update Character Counter and Ring
function updateCharCounter() {
    const text = tweetTextarea.value;
    const charCount = text.length;
    const maxChars = 280;
    const remaining = maxChars - charCount;
    
    charCountNum.textContent = remaining;
    
    // Update progress ring (radius r=14, circumference C=88)
    const circleCircumference = 88;
    const progress = Math.min(charCount / maxChars, 1);
    const dashoffset = circleCircumference - (progress * circleCircumference);
    
    counterProgress.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    counterProgress.style.strokeDashoffset = dashoffset;
    
    // Progress styles / Colors
    if (remaining < 0) {
        counterProgress.style.stroke = '#f4212e';
        charCountNum.classList.add('overlimit');
        btnShareTwitter.disabled = true;
        btnPostSimulated.disabled = true;
        btnShareTwitter.style.opacity = '0.5';
        btnPostSimulated.style.opacity = '0.5';
    } else if (remaining <= 20) {
        counterProgress.style.stroke = '#ffd400';
        charCountNum.classList.remove('overlimit');
        btnShareTwitter.disabled = false;
        btnPostSimulated.disabled = false;
        btnShareTwitter.style.opacity = '1';
        btnPostSimulated.style.opacity = '1';
    } else {
        counterProgress.style.stroke = '#1d9bf0';
        charCountNum.classList.remove('overlimit');
        btnShareTwitter.disabled = false;
        btnPostSimulated.disabled = false;
        btnShareTwitter.style.opacity = '1';
        btnPostSimulated.style.opacity = '1';
    }
}

// Share on Twitter Web Intent
function shareOnTwitter() {
    if (!selectedItem) return;
    
    const tweetText = tweetTextarea.value;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    
    window.open(twitterUrl, '_blank', 'noopener,noreferrer,width=550,height=420');
    showToast("Twitter Web Intent opened!");
}

// Post Simulated Tweet
function postSimulated() {
    if (!selectedItem) return;
    
    const tweetText = tweetTextarea.value;
    
    // Clear simulated empty state if exists
    const emptyMock = simulatedFeedList.querySelector('.simulated-feed-empty');
    if (emptyMock) {
        emptyMock.remove();
    }
    
    // Create new simulated tweet
    const postEl = document.createElement('div');
    postEl.className = 'mock-post';
    
    // Format timestamp
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    postEl.innerHTML = `
        <div class="mock-post-header">
            <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=80&q=80" alt="Avatar" class="mock-post-avatar">
            <div class="mock-post-names">
                <span class="mock-post-display">
                    BigQuery Release Radar
                    <span class="verified-badge">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="#1d9bf0">
                            <path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.17-2.9-.81-3.88-.99-.99-2.5-1.29-3.89-.83C14.68 2.63 13.44 1.75 12 1.75s-2.68.88-3.36 2.21c-1.4-.46-2.9-.16-3.89.83-.98.98-1.27 2.49-.81 3.88C2.63 9.32 1.75 10.56 1.75 12s.88 2.68 2.21 3.36c-.46 1.4-.16 2.9.83 3.89.98.98 2.49 1.27 3.88.81C9.32 21.37 10.56 22.25 12 22.25s2.68-.88 3.36-2.21c1.4.46 2.9.16 3.89-.83.98-.98 1.27-2.49.81-3.88 1.32-.68 2.2-1.92 2.2-3.34zm-11.71 4.25l-3.5-3.5 1.41-1.42 2.09 2.08 5.14-5.14 1.42 1.42-6.56 6.56z"/>
                        </svg>
                    </span>
                    <span class="mock-post-handle">&nbsp;@BQReleaseRadar &middot; ${timeStr}</span>
                </span>
            </div>
        </div>
        <div class="mock-post-body">${escapeHTML(tweetText)}</div>
        <div class="mock-post-actions">
            <button class="mock-post-action-btn repost-btn" onclick="toggleMockRepost(this)">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M17 1l4 4-4 4"></path>
                    <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                    <path d="M7 23l-4-4 4-4"></path>
                    <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                </svg>
                <span class="count">0</span>
            </button>
            <button class="mock-post-action-btn like-btn" onclick="toggleMockLike(this)">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                <span class="count">0</span>
            </button>
        </div>
    `;
    
    // Insert at top of feed
    simulatedFeedList.insertBefore(postEl, simulatedFeedList.firstChild);
    showToast("Posted to your Simulated Feed!");
}

// Utility to escape HTML
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Toggle Simulated Like
window.toggleMockLike = function(btn) {
    const countSpan = btn.querySelector('.count');
    let count = parseInt(countSpan.textContent);
    
    if (btn.classList.contains('liked')) {
        btn.classList.remove('liked');
        btn.querySelector('svg').setAttribute('fill', 'none');
        btn.querySelector('svg').setAttribute('stroke', 'currentColor');
        countSpan.textContent = count - 1;
    } else {
        btn.classList.add('liked');
        btn.querySelector('svg').setAttribute('fill', '#f91880');
        btn.querySelector('svg').setAttribute('stroke', '#f91880');
        countSpan.textContent = count + 1;
    }
};

// Toggle Simulated Repost
window.toggleMockRepost = function(btn) {
    const countSpan = btn.querySelector('.count');
    let count = parseInt(countSpan.textContent);
    
    if (btn.classList.contains('reposted')) {
        btn.classList.remove('reposted');
        countSpan.textContent = count - 1;
    } else {
        btn.classList.add('reposted');
        countSpan.textContent = count + 1;
    }
};

// Toast Notifications
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    toast.classList.remove('hidden');
    
    // Auto hide
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Export current filtered notes to CSV
function exportToCSV() {
    if (filteredNotes.length === 0) {
        showToast("No release notes found to export.");
        return;
    }
    
    // CSV headers
    let csvRows = ["Date,Type,Description,Link"];
    
    // Build rows
    filteredNotes.forEach(day => {
        day.items.forEach(item => {
            const cleanDate = `"${day.date.replace(/"/g, '""')}"`;
            const cleanType = `"${item.type.replace(/"/g, '""')}"`;
            const cleanText = `"${item.text.replace(/"/g, '""')}"`;
            const cleanLink = `"${day.link.replace(/"/g, '""')}"`;
            
            csvRows.push(`${cleanDate},${cleanType},${cleanText},${cleanLink}`);
        });
    });
    
    const csvString = csvRows.join("\n");
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    
    const filterName = activeFilter === 'all' ? 'all' : activeFilter.toLowerCase();
    link.setAttribute("download", `bigquery_release_notes_${filterName}.csv`);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showToast("CSV export downloaded!");
}

