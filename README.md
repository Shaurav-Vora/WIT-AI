# WIT AI — What Is That AI?

**WIT AI** is a powerful, locally-run Chrome Extension that acts as an intelligent jargon decoder. Have you ever read a deeply technical documentation page, an internal corporate wiki, or a complex news article and been completely completely lost by the acronyms and buzzwords? WIT AI solves that. 

Using the Gemini API, WIT AI scans the webpage you are reading and seamlessly translates industry-specific jargon into plain English directly inline, perfectly tailored to your selected reading level/persona.

## Features

- **Auto-Decode:** Automatically scan pages as you browse to instantly detect and subtly highlight confusing terminology in the main body of the article.
- **Audience Personas:** Tell the AI exactly how to define things for you. Choose between options like *Newcomer, Student, Non-technical Person, Executive, or Child* to get definitions specifically tailored to your level of understanding.
- **Interactive Tooltips:** Hover your cursor over any highlighted term to instantly view its full expanded form, a 2-sentence plain English definition, and contextual information on how the term is used in that specific sentence.
- **Right-Click Lookup:** Don't want the AI to scan the whole page? Just select a word, right-click, and choose **'WIT: What is "[text]"?'** to generate a bespoke definition instantly in an inline card. Click the `+` button on the card to wrap the exact word you clicked in a highlight and commit it to your Glossary.
- **Live Glossary Sidebar:** Click the sidebar toggle to open a clean, interactive list of every term decoded on the current page. Clicking a word in the sidebar will effortlessly scroll the window directly to the highlighted instance of the word in the context of the paragraph. 
- **.doc Export:** Instantly download the active dictionary as a formatted Microsoft Word document to save for later studying.
- **Team Share (Export as HTML):** Send the simplified page to a coworker without them needing to install the extension! The `Share` button strips all navigation and ads from the page, turning it into a pristine "Reader View," and bundles it together with the interactive tooltip highlighting into a single, downloadable `.html` file. 

## Requirements
To use WIT AI, you simply need a [Google Gemini API Key](https://aistudio.google.com/app/apikey). The extension uses the cutting-edge `gemini-3-flash-preview` model for incredibly fast stream-based text processing.

## Installation

1. Clone or download this repository to your local machine.
2. Open Google Chrome or Microsoft Edge and navigate to the Extensions page (`chrome://extensions` or `edge://extensions`).
3. Enable **Developer mode** using the toggle switch in the top right corner.
4. Click the **Load unpacked** button in the top left.
5. Select the folder containing this repository's files.
6. The extension will appear in your Chrome toolbar. Pin it for quick access!

## Usage

1. Open the **WIT AI** popup using the extension icon in your browser toolbar.
2. Paste your Gemini API Key into the designated field and click **Save Key**.
3. Select your desired **Target Audience** from the dropdown menu.
4. Hit **Decode this page** to run the tool manually, or toggle **Auto-decode on navigation** to let WIT AI silently highlight jargon on any page you visit securely.
5. If the extension misses a specific word, highlight it with your cursor, right-click, and let WIT AI figure it out for you ad-hoc!
