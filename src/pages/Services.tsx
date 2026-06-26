import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/services')
      .then(res => res.json())
      .then(data => {
        setServices(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="py-20 bg-gray-50 min-h-screen">
      <div className="max-w-[80%] mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Our Services</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive solutions tailored to meet the complex needs of modern enterprises.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading services...</div>
        ) : services.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-8 text-left">
            {services.map((service: any) => (
              <Link 
                key={service.id} 
                to={`/contact?subject=${encodeURIComponent('Inquiry: ' + service.title)}`}
                id={service.slug} 
                className="w-[320px] bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col group overflow-hidden"
              >
                {service.image && (
                  <div className="w-full h-48 overflow-hidden bg-gray-100 relative">
                    <img src={service.image} alt={service.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>
                )}
                
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{service.title}</h3>
                  <p className="text-gray-600 line-clamp-3 mb-6 flex-grow">{service.description}</p>
                  
                  <div className="mt-auto">
                    {service.price_type && service.price_type !== 'Contact Us' && (
                      <div className="mb-4 inline-flex items-center w-fit bg-blue-50 text-blue-700 text-sm font-bold px-3 py-1.5 rounded-lg border border-blue-100">
                        {service.price_currency} {service.price_amount}
                        <span className="font-normal ml-1">
                          {service.price_type === 'Monthly' ? '/ mo' : service.price_type === 'Yearly' ? '/ yr' : ''}
                        </span>
                      </div>
                    )}
                    
                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-blue-600 font-medium group-hover:text-blue-700">
                      <span className="flex items-center gap-2">Contact Us</span>
                      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 bg-white rounded-xl shadow-sm border border-gray-100">
            No services currently available. Please check back later.
          </div>
        )}
      </div>
    </div>
  );
}
