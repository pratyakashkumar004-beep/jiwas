import { makeErroringSearchParamsForUseCache } from "next/dist/server/request/search-params";
/** @type {import('next').NextConfig} */
const nextConfig = {
experimental: {
      serverActions: {
            allowedOrigins: [
                    'localhost:3000',
                            'musical-chainsaw-pjxr5w9665vx2r55j-3000.app.github.dev',
                                  ],
                                      },
                                        },
                                          async headers() {
                                       return [
                                                    {
                                                            source: '/(.*)',
                                                                    headers: [
                                                                              { key: 'X-Content-Type-Options', value: 'nosniff' },
                                                                                        { key: 'X-Frame-Options', value: 'DENY' },
                                                                                                  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                                                                                                          ],
                                                                                                                },
                                                                                                                    ];
                                                                                                                      },
                                                                                                                      };
                                                                                                                      
                                                                                                                      export default nextConfig;
                                                                                                                       */



,









            
         

                                                                    value: 'nosniff',
                                                                              
                                                                                                                            key: 'X-Frame-Options',
                                                                                  
                                                                                                            
                                                                                                         
                                                                                                                                                              
                                                                                                         ,
                                                                                                                                                                                        
                                                                                                                                                                                                              
                                                                                                                                                                    
                                                                                                                                                                                                                           
                                                                                                                                                                  
                                                                                                                                                                                                            
                                                                                                                                                                                       