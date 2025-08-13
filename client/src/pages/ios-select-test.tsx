import { useState } from "react";
import { Globe, User, Phone, Mail, MessageSquare, Copy, Check } from "lucide-react";

export default function IOSSelectTest() {
  const [selectedLocation, setSelectedLocation] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    subject: ""
  });
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyToClipboard = async (text: string, codeId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(codeId);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const downloadTestPage = () => {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>iOS Safari Select Fix - Test Page</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background: #f5f5f5;
            line-height: 1.6;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            border-bottom: 3px solid #007bff;
            padding-bottom: 10px;
        }
        .solution {
            margin: 20px 0;
            padding: 20px;
            border-radius: 8px;
            border: 2px solid #ddd;
        }
        .solution h3 {
            margin-top: 0;
            color: #2c5aa0;
        }
        .code-block {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 4px;
            padding: 15px;
            font-family: 'Monaco', 'Menlo', monospace;
            font-size: 13px;
            overflow-x: auto;
            white-space: pre;
        }
        .form-group {
            position: relative;
            margin: 15px 0;
        }
        .form-group.user-url::after {
            content: "🌍";
            position: absolute;
            left: 12px;
            top: 50%;
            transform: translateY(-50%);
            pointer-events: none;
            z-index: 10;
            font-size: 16px;
        }
        .form-control {
            width: 100%;
            padding: 12px;
            border: 2px solid #ddd;
            border-radius: 4px;
            font-size: 16px;
            box-sizing: border-box;
        }
        
        /* ORIGINAL - Shows the problem */
        .original .form-group.user-url select.form-control {
            padding-left: 12px; /* Not enough space for icon */
        }
        
        /* FIXED - Proper spacing */
        .fixed .form-group.user-url select.form-control {
            padding-left: 50px !important;
            font-size: 16px;
        }
        
        /* iOS Safari specific fix */
        @supports (-webkit-touch-callout: none) {
            .fixed .form-group.user-url select.form-control {
                padding-left: 55px !important;
            }
        }
        
        .problem { background: #ffebee; border-color: #f44336; }
        .solution-box { background: #e8f5e8; border-color: #4caf50; }
        .note {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 10px;
            border-radius: 4px;
            margin: 10px 0;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🌍 iOS Safari Select Dropdown Fix</h1>
        <p><strong>Problem:</strong> World globe icon (::after pseudo-element) overlaps with "Select Your Location" text on iOS Safari.</p>
        
        <div class="solution problem">
            <h3>❌ Original (Problem)</h3>
            <div class="original">
                <div class="form-group user-url">
                    <select class="form-control">
                        <option value="">Select Your Location *</option>
                        <option value="Christchurch">Christchurch</option>
                        <option value="Ashburton">Ashburton</option>
                        <option value="Wanaka">Wanaka</option>
                        <option value="Rolleston">Rolleston</option>
                    </select>
                </div>
            </div>
            <p><em>Icon overlaps with text on iOS Safari</em></p>
        </div>
        
        <div class="solution solution-box">
            <h3>✅ Fixed (Proper Padding)</h3>
            <div class="fixed">
                <div class="form-group user-url">
                    <select class="form-control">
                        <option value="">Select Your Location *</option>
                        <option value="Christchurch">Christchurch</option>
                        <option value="Ashburton">Ashburton</option>
                        <option value="Wanaka">Wanaka</option>
                        <option value="Rolleston">Rolleston</option>
                    </select>
                </div>
            </div>
            <p><em>Proper spacing for the ::after icon</em></p>
        </div>
        
        <h2>CSS Solutions</h2>
        
        <div class="solution">
            <h3>🎯 Minimal Fix (Just Location Select)</h3>
            <div class="code-block">/* MINIMAL FIX - Works with your existing ::after icons */
.form-group.user-url select.form-control {
  padding-left: 50px !important; /* Space for ::after icon */
  font-size: 16px; /* Prevents iOS zoom */
}

/* iOS Safari specific fix */
@supports (-webkit-touch-callout: none) {
  .form-group.user-url select.form-control {
    padding-left: 55px !important; /* Extra space on iOS */
  }
}</div>
        </div>
        
        <div class="solution">
            <h3>🌐 Global Fix (All Form Fields)</h3>
            <div class="code-block">/* GLOBAL FIX - For all form fields with ::after icons */
.form-group select.form-control,
.form-group input.form-control {
  padding-left: 50px !important;
  font-size: 16px; /* Prevents iOS zoom */
}

/* iOS Safari specific fix */
@supports (-webkit-touch-callout: none) {
  .form-group select.form-control,
  .form-group input.form-control {
    padding-left: 55px !important;
  }
}</div>
        </div>
        
        <div class="note">
            <strong>📱 iOS Testing Notes:</strong>
            <ul>
                <li>Test on actual iOS Safari, not desktop Safari</li>
                <li>font-size: 16px prevents unwanted zoom on iOS</li>
                <li>@supports rule adds extra padding specifically for iOS Safari</li>
                <li>Works with your existing ::after icon system - no redesign needed</li>
            </ul>
        </div>
        
        <hr style="margin: 30px 0;">
        <p><small>Generated: ${new Date().toLocaleDateString()} - Standalone HTML test file</small></p>
    </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ios-safari-select-fix.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-white text-xl font-bold mb-4 text-center">
          iOS Select Dropdown Icon Test
        </h1>
        
        <div className="mb-6 text-center">
          <button
            onClick={downloadTestPage}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            data-testid="download-test-page"
          >
            📥 Download Complete Test Page
          </button>
          <p className="text-gray-400 text-xs mt-2">
            Get standalone HTML file with all solutions
          </p>
        </div>
        
        {/* Problem: This form replicates the issue shown in the screenshot */}
        <div className="space-y-4">
          
          {/* Name Field */}
          <div className="form-group user-name relative">
            <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
            <input
              type="text"
              placeholder="Your Name *"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full py-4 pl-12 pr-4 bg-white border-none rounded-none text-gray-700 placeholder-gray-500"
              data-testid="input-name"
            />
          </div>

          {/* Phone Field */}
          <div className="form-group user-phone relative">
            <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
            <input
              type="tel"
              placeholder="Your Phone"
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className="w-full py-4 pl-12 pr-4 bg-white border-none rounded-none text-gray-700 placeholder-gray-500"
              data-testid="input-phone"
            />
          </div>

          {/* Email Field */}
          <div className="form-group user-email relative">
            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
            <input
              type="email"
              placeholder="Your Email *"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="w-full py-4 pl-12 pr-4 bg-white border-none rounded-none text-gray-700 placeholder-gray-500"
              data-testid="input-email"
            />
          </div>

          {/* PROBLEM SELECT - This demonstrates the icon overlap issue */}
          <div className="form-group user-url relative">
            <Globe className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
            <select
              name="location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full py-4 pl-12 pr-4 bg-white border-none rounded-none text-gray-700 appearance-none"
              required
              data-testid="select-location-broken"
            >
              <option value="">Select Your Location *</option>
              <option value="Christchurch">Christchurch</option>
              <option value="Ashburton">Ashburton</option>
              <option value="Wanaka">Wanaka</option>
              <option value="Rolleston">Rolleston</option>
            </select>
          </div>

          {/* Subject Field */}
          <div className="form-group user-subject relative">
            <MessageSquare className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
            <input
              type="text"
              placeholder="Subject"
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value})}
              className="w-full py-4 pl-12 pr-4 bg-white border-none rounded-none text-gray-700 placeholder-gray-500"
              data-testid="input-subject"
            />
          </div>
        </div>

        <div className="mt-8 space-y-6">
          <h2 className="text-white text-lg font-semibold">Solutions with Copy-Paste Code:</h2>
          
          {/* SOLUTION 1: Proper padding for icon + text */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 1: Increase left padding</h3>
            <div className="form-group user-url-fixed-1 relative">
              <Globe className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full py-4 pl-14 pr-4 bg-white border-none rounded-none text-gray-700 appearance-none"
                required
                data-testid="select-location-fix1"
              >
                <option value="">Select Your Location *</option>
                <option value="Christchurch">Christchurch</option>
                <option value="Ashburton">Ashburton</option>
                <option value="Wanaka">Wanaka</option>
                <option value="Rolleston">Rolleston</option>
              </select>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={() => copyToClipboard(`<div class="relative">
  <Icon class="absolute left-4 top-1/2 transform -translate-y-1/2 z-10" />
  <select class="w-full py-4 pl-14 pr-4 appearance-none">
    <option value="">Select Your Location *</option>
  </select>
</div>

/* CSS */
.select-fix { padding-left: 3.5rem !important; }`, 'solution1')}
                className="flex items-center gap-2 px-3 py-2 bg-green-700 text-white rounded text-xs hover:bg-green-600 transition-colors"
                data-testid="copy-solution1"
              >
                {copiedCode === 'solution1' ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy HTML + CSS
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SOLUTION 2: Icon outside with flex layout */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 2: Flex layout with icon outside</h3>
            <div className="form-group user-url-fixed-2 flex items-center bg-white">
              <Globe className="ml-4 text-gray-500 h-5 w-5 flex-shrink-0" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="flex-1 py-4 pl-3 pr-4 bg-transparent border-none text-gray-700 appearance-none focus:outline-none"
                required
                data-testid="select-location-fix2"
              >
                <option value="">Select Your Location *</option>
                <option value="Christchurch">Christchurch</option>
                <option value="Ashburton">Ashburton</option>
                <option value="Wanaka">Wanaka</option>
                <option value="Rolleston">Rolleston</option>
              </select>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={() => copyToClipboard(`<div class="flex items-center bg-white">
  <Icon class="ml-4 flex-shrink-0" />
  <select class="flex-1 py-4 pl-3 pr-4 bg-transparent appearance-none">
    <option value="">Select Your Location *</option>
  </select>
</div>

/* CSS */
.select-container { display: flex; align-items: center; }
.select-icon { flex-shrink: 0; }`, 'solution2')}
                className="flex items-center gap-2 px-3 py-2 bg-green-700 text-white rounded text-xs hover:bg-green-600 transition-colors"
                data-testid="copy-solution2"
              >
                {copiedCode === 'solution2' ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy Flex Solution
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SOLUTION 3: Custom wrapper approach */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 3: Custom wrapper (iOS-safe)</h3>
            <div className="form-group user-url-fixed-3 relative bg-white">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                <Globe className="text-gray-500 h-5 w-5" />
              </div>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full py-4 pl-16 pr-8 bg-transparent border-none text-gray-700 appearance-none focus:outline-none ios-select-fix"
                required
                data-testid="select-location-fix3"
              >
                <option value="">Select Your Location *</option>
                <option value="Christchurch">Christchurch</option>
                <option value="Ashburton">Ashburton</option>
                <option value="Wanaka">Wanaka</option>
                <option value="Rolleston">Rolleston</option>
              </select>
              {/* Custom dropdown arrow */}
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <svg className="h-4 w-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={() => copyToClipboard(`<div class="relative bg-white">
  <div class="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
    <Icon class="h-5 w-5" />
  </div>
  <select class="w-full py-4 pl-16 pr-8 bg-transparent appearance-none ios-select-fix">
    <option value="">Select Your Location *</option>
  </select>
</div>

/* CSS */
.ios-select-fix {
  -webkit-appearance: none;
  padding-left: 4rem !important;
  font-size: 16px; /* Prevents iOS zoom */
}`, 'solution3')}
                className="flex items-center gap-2 px-3 py-2 bg-green-700 text-white rounded text-xs hover:bg-green-600 transition-colors"
                data-testid="copy-solution3"
              >
                {copiedCode === 'solution3' ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy iOS-Safe Solution
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SOLUTION 4: Using Tailwind Select component pattern */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 4: Modern component approach</h3>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                <Globe className="text-gray-500 h-5 w-5" />
              </div>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="block w-full py-4 pl-16 pr-10 text-gray-700 bg-white border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 select-modern"
                data-testid="select-location-fix4"
              >
                <option value="">Select Your Location *</option>
                <option value="Christchurch">Christchurch</option>
                <option value="Ashburton">Ashburton</option>
                <option value="Wanaka">Wanaka</option>
                <option value="Rolleston">Rolleston</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                <svg className="h-4 w-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={() => copyToClipboard(`<div class="relative">
  <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
    <Icon class="h-5 w-5" />
  </div>
  <select class="block w-full py-4 pl-16 pr-10 focus:ring-2 select-modern">
    <option value="">Select Your Location *</option>
  </select>
  <div class="absolute inset-y-0 right-0 flex items-center pointer-events-none">
    <svg><!-- Custom arrow --></svg>
  </div>
</div>

/* CSS */
.select-modern {
  -webkit-appearance: none;
  background-image: none;
  font-size: 16px; /* Prevents iOS zoom */
}`, 'solution4')}
                className="flex items-center gap-2 px-3 py-2 bg-green-700 text-white rounded text-xs hover:bg-green-600 transition-colors"
                data-testid="copy-solution4"
              >
                {copiedCode === 'solution4' ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy Modern Solution
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-4">
          <div className="p-4 bg-red-900 rounded text-white text-sm">
            <h3 className="font-semibold mb-2">Original Problem Code (from your Chrome Dev Tools):</h3>
            <div className="bg-black p-3 rounded text-xs text-gray-300 font-mono overflow-x-auto">
              <div className="mb-2 text-red-400">Broken HTML:</div>
              <div className="mb-2">{`<div class="form-group user-url">`}</div>
              <div className="mb-2">{`  <select name="location" class="form-control" required>`}</div>
              <div className="mb-2">{`    <option value>Select Your Location *</option>`}</div>
              <div className="mb-2">{`    <option value="Christchurch">Christchurch</option>`}</div>
              <div className="mb-2">{`  </select>`}</div>
              <div className="mb-2">{`::after`}</div>
              <div className="mb-2">{`</div>`}</div>
              <div className="mt-3 text-red-400">The Problem:</div>
              <div className="mb-1">• Icon (probably from ::after or ::before) overlaps text</div>
              <div>• No adequate left padding for the icon space</div>
            </div>
          </div>

          <div className="p-4 bg-green-900 rounded text-white text-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">Simple Fix for Your ::after System:</h3>
              <button
                onClick={() => copyToClipboard(`/* MINIMAL FIX - Works with your existing ::after icons */
.form-group.user-url select.form-control {
  padding-left: 50px !important; /* Space for ::after icon */
  font-size: 16px; /* Prevents iOS zoom */
}

/* iOS Safari specific fix */
@supports (-webkit-touch-callout: none) {
  .form-group.user-url select.form-control {
    padding-left: 55px !important; /* Extra space on iOS */
  }
}`, 'minimal-fix')}
                className="flex items-center gap-2 px-3 py-1 bg-white text-green-900 rounded text-xs hover:bg-gray-100 transition-colors font-medium"
                data-testid="copy-minimal-fix"
              >
                {copiedCode === 'minimal-fix' ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy Minimal Fix
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-green-200 mb-2">This keeps your existing ::after icons - just adds proper padding so they don't overlap text on iOS</p>
            
            <div className="bg-yellow-800 p-2 rounded text-xs">
              <strong>No Redesign Needed!</strong> This works with your current form design system that uses ::after for all icons.
            </div>
          </div>

          <div className="p-4 bg-blue-800 rounded text-white text-sm">
            <h3 className="font-semibold mb-2">Alternative: Global Fix for All Form Fields</h3>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs">If all your form fields have the same issue:</span>
              <button
                onClick={() => copyToClipboard(`/* GLOBAL FIX - For all form fields with ::after icons */
.form-group select.form-control,
.form-group input.form-control {
  padding-left: 50px !important;
  font-size: 16px; /* Prevents iOS zoom */
}

/* iOS Safari specific fix */
@supports (-webkit-touch-callout: none) {
  .form-group select.form-control,
  .form-group input.form-control {
    padding-left: 55px !important;
  }
}`, 'global-fix')}
                className="flex items-center gap-2 px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-500 transition-colors"
                data-testid="copy-global-fix"
              >
                {copiedCode === 'global-fix' ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy Global Fix
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-blue-200">This fixes the padding for all form inputs and selects at once</p>
          </div>

          <div className="p-4 bg-blue-900 rounded text-white text-sm">
            <h3 className="font-semibold mb-2">iOS-Specific Notes:</h3>
            <ul className="space-y-1 text-xs">
              <li>• iOS Safari adds native styling to selects that can interfere with custom icons</li>
              <li>• Use adequate left padding (3.5rem to 4rem) when icons are positioned absolutely</li>
              <li>• Consider flex layouts for more predictable icon placement</li>
              <li>• Test on actual iOS devices as desktop Safari may render differently</li>
              <li>• appearance-none removes native arrow but doesn't affect text positioning on iOS</li>
              <li>• font-size: 16px prevents unwanted zoom when focusing on iOS</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}