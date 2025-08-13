import { useState } from "react";
import { MapPin, User, Phone, Mail, MessageSquare } from "lucide-react";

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
            <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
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
          <h2 className="text-white text-lg font-semibold">Solutions:</h2>
          
          {/* SOLUTION 1: Proper padding for icon + text */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 1: Increase left padding</h3>
            <div className="form-group user-url-fixed-1 relative">
              <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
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
          </div>

          {/* SOLUTION 2: Icon outside with flex layout */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 2: Flex layout with icon outside</h3>
            <div className="form-group user-url-fixed-2 flex items-center bg-white">
              <MapPin className="ml-4 text-gray-500 h-5 w-5 flex-shrink-0" />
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
          </div>

          {/* SOLUTION 3: Custom wrapper approach */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 3: Custom wrapper (iOS-safe)</h3>
            <div className="form-group user-url-fixed-3 relative bg-white">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                <MapPin className="text-gray-500 h-5 w-5" />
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
          </div>

          {/* SOLUTION 4: Using Tailwind Select component pattern */}
          <div className="space-y-2">
            <h3 className="text-blue-400 text-sm font-medium">Solution 4: Modern component approach</h3>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                <MapPin className="text-gray-500 h-5 w-5" />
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
          </div>
        </div>

        <div className="mt-8 p-4 bg-blue-900 rounded text-white text-sm">
          <h3 className="font-semibold mb-2">iOS-Specific Notes:</h3>
          <ul className="space-y-1 text-xs">
            <li>• iOS Safari adds native styling to selects that can interfere with custom icons</li>
            <li>• Use adequate left padding (pl-14 to pl-16) when icons are positioned absolutely</li>
            <li>• Consider flex layouts for more predictable icon placement</li>
            <li>• Test on actual iOS devices as desktop Safari may render differently</li>
            <li>• appearance-none removes native arrow but doesn't affect text positioning on iOS</li>
          </ul>
        </div>
      </div>
    </div>
  );
}