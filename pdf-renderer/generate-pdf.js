const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

async function generatePdf() {
    const args = process.argv.slice(2);
    if (args.length < 2) {
        console.error("Usage: node generate-pdf.js <inputHtmlPath> <outputPdfPath>");
        process.exit(1);
    }

    const inputHtmlPath = path.resolve(args[0]);
    const outputPdfPath = path.resolve(args[1]);

    if (!fs.existsSync(inputHtmlPath)) {
        console.error(`Input HTML file does not exist: ${inputHtmlPath}`);
        process.exit(1);
    }

    console.log(`Launching Puppeteer to render: ${inputHtmlPath}`);
    
    // Find system Chrome/Edge to avoid downloading Chromium
    const browserPaths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
    ];
    let executablePath = undefined;
    for (const p of browserPaths) {
        if (fs.existsSync(p)) {
            executablePath = p;
            console.log(`Found system browser for PDF rendering: ${p}`);
            break;
        }
    }

    const launchOptions = {
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    };
    if (executablePath) {
        launchOptions.executablePath = executablePath;
    }

    const browser = await puppeteer.launch(launchOptions);

    try {
        const page = await browser.newPage();
        
        // Convert local path to file:// URL
        const fileUrl = `file://${inputHtmlPath}`;
        
        // Go to URL and wait for page to load
        await page.goto(fileUrl, {
            waitUntil: 'networkidle0',
            timeout: 30000
        });

        // Add a small delay for any layout engine or paged.js rendering
        await new Promise(r => setTimeout(r, 1000));

        console.log(`Compiling A4 PDF to: ${outputPdfPath}`);
        await page.pdf({
            path: outputPdfPath,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true, // Respect CSS @page declarations
            margin: {
                top: '0',
                right: '0',
                bottom: '0',
                left: '0'
            }
        });

        console.log("PDF generated successfully!");
    } catch (err) {
        console.error("Failed to generate PDF:", err);
        process.exit(1);
    } finally {
        await browser.close();
    }
}

generatePdf();
