# Anki Card Generator - Granular Implementation Tasks

## Phase 1: Research & Setup (Week 1)

### 1.1 Research serverless backend options for GitHub Pages
- [ ] **Note**: This step is now SKIP - Using pure GitHub Pages approach
- [ ] Document the decision in README.md

### 1.2 Set up development environment
- [x] Install VS Code or preferred editor
- [x] Install Git if not already installed: `git --version`
- [x] Install Node.js for local development server: `node --version` (v18+ recommended)
- [x] Install Live Server extension for VS Code or use Python: `python3 -m http.server 8000`
- [x] **Validation**: Run `npm --version` to confirm npm is available

### 1.3 Create project structure and repository
- [ ] Create private GitHub repository named `anki-card-generator`
  - Go to github.com/new
  - Select "Private" 
  - Initialize with README
  - Add .gitignore (Node template)
- [ ] Clone repository locally: `git clone git@github.com:YOUR_USERNAME/anki-card-generator.git`
- [ ] Navigate to project: `cd anki-card-generator`
- [x] Create file structure:
  ```bash
  touch index.html
  touch style.css
  touch app.js
  touch api-handler.js
  touch anki-formatter.js
  touch prompts.js
  mkdir assets
  touch assets/.gitkeep
  ```
- [x] Create initial HTML boilerplate in index.html
- [ ] Commit initial structure: 
  ```bash
  git add .
  git commit -m "Initial project structure"
  git push origin main
  ```
- [ ] **Validation**: Visit GitHub repo and confirm all files are present

### 1.4 Gather Anki card examples and best practices
- [x] Create `docs/` folder: `mkdir docs`
- [x] Create best practices document: `touch docs/anki-best-practices.md`
- [x] Copy key points from https://docs.ankiweb.net/editing.html
- [x] Document card format examples:
  - Basic: `Question[TAB]Answer`
  - Cloze: `The {{c1::answer}} is correct`
  - Multi-cloze: `{{c1::Term}} means {{c2::definition}}`
- [x] Create sample cards file: `touch docs/sample-cards.txt`
- [x] **Validation**: Review docs/ folder has both files with content

## Phase 2: API Integration (Week 2)

### 2.1 Create client-side API wrapper functions
- [x] Create API handler structure in `api-handler.js`:
  ```javascript
  // api-handler.js
  const API_ENDPOINTS = {
    chatgpt: 'https://api.openai.com/v1/chat/completions',
    claude: 'https://api.anthropic.com/v1/messages',
    gemini: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent'
  };
  ```
- [x] Implement base request function with headers
- [x] Add timeout handling (5 second limit)
- [x] Create model-specific wrapper functions
- [x] **Common Pitfall**: CORS issues - may need to use proxy or check API docs for CORS support
- [x] **Validation**: Test with console.log outputs before real API calls

### 2.2 Implement API key file parser
- [x] Add file input to HTML: `<input type="file" id="api-key-file" accept=".txt">`
- [x] Create parser function in `app.js`:
  ```javascript
  function parseApiKeyFile(fileContent) {
    const keys = {};
    const lines = fileContent.split('\n');
    // Parse "ChatGPT: sk-..." format
    return keys;
  }
  ```
- [x] Add file reader implementation:
  ```javascript
  document.getElementById('api-key-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (e) => parseApiKeyFile(e.target.result);
    reader.readAsText(file);
  });
  ```
- [x] Store parsed keys in memory (not localStorage)
- [x] **Validation**: Upload test file and check console for parsed keys

### 2.3 Add API key validation
- [x] Create validation patterns:
  ```javascript
  const KEY_PATTERNS = {
    chatgpt: /^sk-(proj-[a-zA-Z0-9]{36,52}|[a-zA-Z0-9]{40,52})$/,
    claude: /^sk-ant-[a-zA-Z0-9-_]{40,80}$/,
    gemini: /^AIzaSy[a-zA-Z0-9-_]{30,45}$/
  };
  ```
- [x] Add validation function for each API
- [x] Create visual indicators (✓ or ✗) for each API
- [x] Update UI to show which APIs are available
- [x] **Validation**: Test with invalid keys and confirm error display

### 2.4 Create error handling for API calls
- [x] Implement standardized error response handler
- [x] Add specific error messages:
  - Rate limit exceeded
  - Invalid API key
  - Network timeout
  - Model unavailable
- [x] Create user-friendly error display
- [x] Add retry mechanism with exponential backoff
- [x] **Validation**: Test with invalid key and confirm graceful error

## Phase 3: Security Setup (Week 3)

### 3.1 Set up private GitHub repository
- [ ] Verify repository is set to Private in Settings
- [x] Add .gitignore entries:
  ```
  api-keys.txt
  *.env
  .DS_Store
  node_modules/
  ```
- [x] Create example keys file: `touch api-keys.example.txt`
- [x] Add template content:
  ```
  ChatGPT: sk-...your-key-here...
  Claude: sk-ant-...your-key-here...
  Gemini: AIza...your-key-here...
  ```
- [x] **Validation**: Run `git status` and confirm api-keys.txt is not tracked

### 3.2 Configure GitHub Pages for private repo
- [ ] Go to repository Settings → Pages
- [ ] Source: Deploy from branch
- [ ] Branch: main / root
- [ ] Click Save
- [ ] Wait for deployment (check Actions tab)
- [ ] Note the URL: `https://YOUR_USERNAME.github.io/anki-card-generator/`
- [ ] **Validation**: Visit URL while logged into GitHub
- [ ] **Validation**: Open incognito window and confirm 404 error

### 3.3 Implement client-side API key handling
- [x] Create secure key storage object:
  ```javascript
  const ApiKeyManager = {
    keys: {},
    setKey(service, key) {
      this.keys[service] = key;
    },
    getKey(service) {
      return this.keys[service];
    },
    clearAll() {
      this.keys = {};
    }
  };
  ```
- [x] Add beforeunload listener to clear keys
- [x] Implement session timeout (30 minutes)
- [x] **Validation**: Refresh page and confirm keys are cleared

### 3.4 Add key validation and error handling
- [ ] Create pre-flight check before API calls
- [ ] Add loading states during validation
- [ ] Implement fallback for API failures
- [ ] Add clear error messages for missing keys
- [ ] **Validation**: Try to generate cards without keys loaded

## Phase 4: Frontend Development (Week 4-5)

### 4.1 Create HTML structure
- [ ] Build semantic HTML skeleton:
  ```html
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Anki Card Generator</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>Anki Card Generator</h1>
      <div id="api-status"></div>
    </header>
    <main>
      <section id="api-section"></section>
      <section id="input-section"></section>
      <section id="output-section"></section>
    </main>
    <footer></footer>
    <script src="app.js" type="module"></script>
  </body>
  </html>
  ```
- [ ] Add accessibility attributes (aria-labels, roles)
- [ ] Include semantic tags (nav, article, section)
- [ ] **Validation**: Run HTML validator at validator.w3.org

### 4.2 Design responsive CSS layout
- [ ] Set up CSS reset and variables:
  ```css
  :root {
    --primary-blue: #0066CC;
    --background: #f5f5f5;
    --card-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }
  ```
- [ ] Create mobile-first grid layout
- [ ] Add breakpoints:
  - Mobile: < 768px
  - Tablet: 768px - 1024px  
  - Desktop: > 1024px
- [ ] Style components with BEM naming
- [ ] **Validation**: Test on phone, tablet, desktop sizes

### 4.3 Implement textarea and file upload
- [ ] Create expandable textarea:
  ```html
  <textarea id="input-text" 
    rows="10" 
    maxlength="10000"
    placeholder="Paste your text here..."></textarea>
  <div id="char-count">0 / 10,000</div>
  ```
- [ ] Add character counter functionality
- [ ] Implement file upload for .txt/.md
- [ ] Add drag-and-drop support
- [ ] **Validation**: Test with 10,000 character input

### 4.4 Add model selection dropdown
- [ ] Create styled select element:
  ```html
  <select id="model-select">
    <option value="chatgpt" selected>ChatGPT</option>
    <option value="claude">Claude</option>
    <option value="gemini">Gemini</option>
  </select>
  ```
- [ ] Add model availability indicators
- [ ] Disable unavailable options
- [ ] Store selection preference in localStorage
- [ ] **Validation**: Switch models and verify persistence

### 4.5 Create card display containers
- [ ] Design card component structure:
  ```html
  <div class="card-container" data-card-id="123">
    <div class="card-header">
      <span class="card-type">Basic</span>
      <span class="card-timestamp">2:34 PM</span>
    </div>
    <div class="card-content">
      <div class="card-front"></div>
      <div class="card-back"></div>
    </div>
    <div class="card-actions">
      <button class="copy-anki">Copy for Anki</button>
      <button class="copy-text">Copy as Text</button>
      <button class="edit-card">Edit</button>
    </div>
  </div>
  ```
- [ ] Add smooth animations for card appearance
- [ ] Implement card flip preview
- [ ] **Validation**: Create dummy cards and test all buttons

## Phase 5: AI Integration (Week 6)

### 5.1 Integrate ChatGPT API
- [ ] Implement OpenAI API call:
  ```javascript
  async function callChatGPT(prompt, apiKey) {
    const response = await fetch(API_ENDPOINTS.chatgpt, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{role: 'user', content: prompt}],
        temperature: 0.7
      })
    });
  }
  ```
- [ ] Parse response for card content
- [ ] Handle streaming responses if available
- [ ] **Common Pitfall**: Check OpenAI's CORS policy
- [ ] **Validation**: Generate test cards with real API key

### 5.2 Integrate Claude API
- [ ] Implement Anthropic API call
- [ ] Handle Claude's specific response format
- [ ] Add Claude-specific prompt optimizations
- [ ] Test with same input as ChatGPT
- [ ] **Validation**: Compare output quality between models

### 5.3 Integrate Gemini API
- [ ] Implement Google AI API call
- [ ] Handle Gemini's safety filters
- [ ] Add retry logic for filtered content
- [ ] **Common Pitfall**: Gemini may require different auth method
- [ ] **Validation**: Test with technical content

### 5.4 Implement prompt templates
- [ ] Create prompts.js with templates
- [ ] Include Anki best practices in system prompt
- [ ] Add dynamic card count based on input length
- [ ] Create model-specific optimizations
- [ ] **Validation**: Test same input across all models

## Phase 6: Card Management Features (Week 7)

### 6.1 Add copy-to-clipboard functionality
- [ ] Implement clipboard API:
  ```javascript
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied!');
    } catch (err) {
      fallbackCopy(text);
    }
  }
  ```
- [ ] Create fallback for older browsers
- [ ] Add visual feedback (button color change)
- [ ] Format for Anki: `Question[TAB]Answer`
- [ ] **Validation**: Test copy and paste into Anki

### 6.2 Implement card editing
- [ ] Make card content editable on click
- [ ] Add save/cancel buttons during edit
- [ ] Preserve cloze formatting during edit
- [ ] Update copy buttons after edit
- [ ] **Validation**: Edit card and verify changes persist

### 6.3 Create bulk export feature
- [ ] Add "Export All" button
- [ ] Generate .txt file with all cards
- [ ] Format with proper line breaks
- [ ] Include timestamp in filename
- [ ] **Validation**: Import exported file into Anki

### 6.4 Add visual feedback systems
- [ ] Create toast notification system
- [ ] Add loading spinners during API calls
- [ ] Implement progress bar for multiple cards
- [ ] Add success/error animations
- [ ] **Validation**: Test all user interactions

## Phase 7: Testing & Optimization (Week 8)

### 7.1 Unit testing setup
- [x] Install Jest: `npm init -y && npm install --save-dev jest`
- [x] Create test files:
  ```bash
  mkdir tests
  touch tests/api-handler.test.js
  touch tests/anki-formatter.test.js
  touch tests/parser.test.js
  ```
- [x] Write tests for key parsing
- [x] Test card formatting functions
- [x] **Validation**: Run `npm test` and ensure all pass

### 7.2 Manual testing checklist
- [ ] Test on Chrome, Firefox, Safari
- [ ] Test on iOS Safari and Chrome Android
- [ ] Verify private repo access control
- [ ] Test with slow network (DevTools throttling)
- [ ] Test with 10,000 character input
- [ ] Try invalid API keys
- [ ] Test session timeout
- [ ] **Validation**: Document any issues found

### 7.3 Performance optimization
- [ ] Minify CSS and JavaScript for production
- [ ] Optimize images (if any)
- [ ] Add caching headers in meta tags
- [ ] Lazy load non-critical resources
- [ ] **Validation**: Test load time < 2 seconds

### 7.4 Security audit
- [ ] Verify no API keys in source code
- [ ] Check browser console for exposed data
- [ ] Test XSS with malicious input
- [ ] Verify HTTPS is enforced
- [ ] **Validation**: Run security scanner

## Phase 8: Deployment (Week 9)

### 8.1 Prepare for production
- [ ] Create production branch: `git checkout -b production`
- [ ] Remove all console.log statements
- [ ] Update README with setup instructions
- [ ] Add LICENSE file
- [ ] **Validation**: Review all files for sensitive data

### 8.2 Deploy to GitHub Pages
- [ ] Merge to main: `git checkout main && git merge production`
- [ ] Push changes: `git push origin main`
- [ ] Check GitHub Actions for build status
- [ ] Verify deployment at your GitHub Pages URL
- [ ] **Validation**: Access from different device

### 8.3 Final configuration
- [ ] Test full workflow end-to-end
- [ ] Create demo video or GIF for README
- [ ] Document keyboard shortcuts (if any)
- [ ] Add troubleshooting section to docs
- [ ] **Validation**: Have someone else test it

### 8.4 Post-launch checklist
- [ ] Monitor browser console for errors
- [ ] Test each API with real keys
- [ ] Verify card import in Anki desktop
- [ ] Document any platform-specific issues
- [ ] Create backup of working version
- [ ] **Validation**: Successfully create and import 10 cards

## Common Issues & Solutions

### CORS Errors
- Some APIs may not allow direct browser calls
- Solution: Consider using a proxy service or checking for official CORS endpoints
- Fallback: Show clear instructions for alternative methods

### API Rate Limits
- Implement client-side request throttling
- Show remaining quota if API provides it
- Queue requests if multiple cards being generated

### Mobile Clipboard
- Some mobile browsers restrict clipboard access
- Provide fallback selection method
- Show manual copy instructions if needed

### Session Management
- Keys cleared on refresh is intentional for security
- Consider adding "Remember settings" (not keys)
- Show clear indicators when keys are loaded