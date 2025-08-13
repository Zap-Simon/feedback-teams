import { useState } from "react";
import { Globe, User, Phone, Mail, MessageSquare } from "lucide-react";

export default function IOSSelectTest() {
  const [selectedLocation, setSelectedLocation] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    subject: ""
  });

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-white text-xl font-bold mb-6 text-center">
          iOS Select Dropdown Icon Test
        </h1>
        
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
            <div className="bg-gray-800 p-3 rounded text-xs text-gray-300 font-mono overflow-x-auto">
              <div className="mb-2 text-green-400">HTML:</div>
              <div className="mb-2">{`<div class="relative">`}</div>
              <div className="mb-2">{`  <Icon class="absolute left-4 top-1/2 transform -translate-y-1/2 z-10" />`}</div>
              <div className="mb-2">{`  <select class="w-full py-4 pl-14 pr-4 appearance-none">`}</div>
              <div className="mb-2">{`    <option value="">Select Your Location *</option>`}</div>
              <div className="mb-2">{`  </select>`}</div>
              <div className="mb-2">{`</div>`}</div>
              <div className="mt-3 text-green-400">CSS Key:</div>
              <div>{`padding-left: 3.5rem; /* 56px - enough space for icon */`}</div>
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
            <div className="bg-gray-800 p-3 rounded text-xs text-gray-300 font-mono overflow-x-auto">
              <div className="mb-2 text-green-400">HTML:</div>
              <div className="mb-2">{`<div class="flex items-center bg-white">`}</div>
              <div className="mb-2">{`  <Icon class="ml-4 flex-shrink-0" />`}</div>
              <div className="mb-2">{`  <select class="flex-1 py-4 pl-3 pr-4 bg-transparent appearance-none">`}</div>
              <div className="mb-2">{`    <option value="">Select Your Location *</option>`}</div>
              <div className="mb-2">{`  </select>`}</div>
              <div className="mb-2">{`</div>`}</div>
              <div className="mt-3 text-green-400">CSS Key:</div>
              <div>{`display: flex; /* Icon and select in flex container */`}</div>
              <div>{`flex-shrink: 0; /* Prevent icon from shrinking */`}</div>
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
            <div className="bg-gray-800 p-3 rounded text-xs text-gray-300 font-mono overflow-x-auto">
              <div className="mb-2 text-green-400">HTML:</div>
              <div className="mb-2">{`<div class="relative bg-white">`}</div>
              <div className="mb-2">{`  <div class="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">`}</div>
              <div className="mb-2">{`    <Icon class="h-5 w-5" />`}</div>
              <div className="mb-2">{`  </div>`}</div>
              <div className="mb-2">{`  <select class="w-full py-4 pl-16 pr-8 bg-transparent appearance-none ios-select-fix">`}</div>
              <div className="mb-2">{`    <option value="">Select Your Location *</option>`}</div>
              <div className="mb-2">{`  </select>`}</div>
              <div className="mb-2">{`</div>`}</div>
              <div className="mt-3 text-green-400">CSS (.ios-select-fix):</div>
              <div className="mb-1">{`-webkit-appearance: none;`}</div>
              <div className="mb-1">{`padding-left: 4rem !important; /* 64px */`}</div>
              <div className="mb-1">{`font-size: 16px; /* Prevents iOS zoom */`}</div>
              <div>{`pointer-events: none; /* For icon wrapper */`}</div>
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
            <div className="bg-gray-800 p-3 rounded text-xs text-gray-300 font-mono overflow-x-auto">
              <div className="mb-2 text-green-400">HTML:</div>
              <div className="mb-2">{`<div class="relative">`}</div>
              <div className="mb-2">{`  <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">`}</div>
              <div className="mb-2">{`    <Icon class="h-5 w-5" />`}</div>
              <div className="mb-2">{`  </div>`}</div>
              <div className="mb-2">{`  <select class="block w-full py-4 pl-16 pr-10 focus:ring-2 select-modern">`}</div>
              <div className="mb-2">{`    <option value="">Select Your Location *</option>`}</div>
              <div className="mb-2">{`  </select>`}</div>
              <div className="mb-2">{`  <div class="absolute inset-y-0 right-0 flex items-center pointer-events-none">`}</div>
              <div className="mb-2">{`    <svg><!-- Custom arrow --></svg>`}</div>
              <div className="mb-2">{`  </div>`}</div>
              <div className="mb-2">{`</div>`}</div>
              <div className="mt-3 text-green-400">CSS (.select-modern):</div>
              <div className="mb-1">{`-webkit-appearance: none;`}</div>
              <div className="mb-1">{`background-image: none;`}</div>
              <div>{`font-size: 16px; /* Prevents iOS zoom */`}</div>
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
            <h3 className="font-semibold mb-2">Complete HTML + CSS Fix (Copy-Paste Ready):</h3>
            <div className="bg-black p-3 rounded text-xs text-gray-300 font-mono overflow-x-auto">
              <div className="mb-2 text-green-400">/* FULL HTML STRUCTURE (matching your website) */</div>
              <div className="mb-1">{`<section aria-label="contact" class="whitepage no-bottom no-top">`}</div>
              <div className="mb-1">{`  <div class="container-fluid m-5-hor">`}</div>
              <div className="mb-1">{`    <div class="row">`}</div>
              <div className="mb-1">{`      <div class="col-md-8" style="margin-bottom: 40px;">`}</div>
              <div className="mb-1">{`        <form id="upload-form" class="dropzone dz-clickable">`}</div>
              <div className="mb-1">{`          <div class="row"></div>`}</div>
              <div className="mb-1">{`          <div class="form-group user-email"></div>`}</div>
              <div className="mb-3 text-yellow-400">{`          <!-- FIXED LOCATION SELECT -->`}</div>
              <div className="mb-1">{`          <div class="form-group user-url">`}</div>
              <div className="mb-1">{`            <select name="location" class="form-control" required>`}</div>
              <div className="mb-1">{`              <option value="">Select Your Location *</option>`}</div>
              <div className="mb-1">{`              <option value="Christchurch">Christchurch</option>`}</div>
              <div className="mb-1">{`              <option value="Ashburton">Ashburton</option>`}</div>
              <div className="mb-1">{`              <option value="Wanaka">Wanaka</option>`}</div>
              <div className="mb-1">{`              <option value="Rolleston">Rolleston</option>`}</div>
              <div className="mb-1">{`            </select>`}</div>
              <div className="mb-1">{`          </div>`}</div>
              <div className="mb-1">{`          <div class="form-group user-subject"></div>`}</div>
              <div className="mb-1">{`          <div class="form-group user-message"></div>`}</div>
              <div className="mb-1">{`        </form>`}</div>
              <div className="mb-1">{`      </div>`}</div>
              <div className="mb-1">{`    </div>`}</div>
              <div className="mb-1">{`  </div>`}</div>
              <div className="mb-3">{`</section>`}</div>
              
              <div className="mb-3 text-green-400">/* CSS FIX - Add this to your stylesheet */</div>
              <div className="mb-1">{`.form-group.user-url {`}</div>
              <div className="mb-1">{`  position: relative;`}</div>
              <div className="mb-1">{`}`}</div>
              <div className="mb-1"></div>
              <div className="mb-1">{`.form-group.user-url::before {`}</div>
              <div className="mb-1">{`  content: "🌍"; /* World globe icon */`}</div>
              <div className="mb-1">{`  position: absolute;`}</div>
              <div className="mb-1">{`  left: 12px;`}</div>
              <div className="mb-1">{`  top: 50%;`}</div>
              <div className="mb-1">{`  transform: translateY(-50%);`}</div>
              <div className="mb-1">{`  pointer-events: none;`}</div>
              <div className="mb-1">{`  z-index: 10;`}</div>
              <div className="mb-1">{`  font-size: 16px;`}</div>
              <div className="mb-1">{`}`}</div>
              <div className="mb-1"></div>
              <div className="mb-1">{`.form-group.user-url select.form-control {`}</div>
              <div className="mb-1">{`  padding-left: 50px !important; /* Space for globe icon */`}</div>
              <div className="mb-1">{`  -webkit-appearance: none;`}</div>
              <div className="mb-1">{`  appearance: none;`}</div>
              <div className="mb-1">{`  font-size: 16px; /* Prevents iOS zoom */`}</div>
              <div className="mb-1">{`  background-image: none;`}</div>
              <div className="mb-1">{`}`}</div>
              <div className="mb-1"></div>
              <div className="mb-1 text-green-400">{`/* iOS Safari specific fix */`}</div>
              <div className="mb-1">{`@supports (-webkit-touch-callout: none) {`}</div>
              <div className="mb-1">{`  .form-group.user-url select.form-control {`}</div>
              <div className="mb-1">{`    padding-left: 55px !important; /* Extra space on iOS */`}</div>
              <div className="mb-1">{`  }`}</div>
              <div className="mb-1">{`}`}</div>
            </div>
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