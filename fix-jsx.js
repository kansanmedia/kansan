const fs = require('fs');
const path = require('path');
const file = path.join('e:', 'project', 'Kansan-Group-main', 'src', 'pages', 'admin', 'Services.tsx');
let code = fs.readFileSync(file, 'utf8');

// Replace duplicate title/slug fields
const searchStr = `
            <div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value, slug: e.target.value.toLowerCase().replace(/\\s+/g, '-') })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
`;

code = code.replace(searchStr.trim(), '');
fs.writeFileSync(file, code);
console.log('Fixed JSX');
