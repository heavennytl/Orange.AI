const axios = require('axios');

async function testLogin() {
  try {
    const response = await axios.post('http://47.250.188.111/api/v1/auth/login', {
      email: 'heavennytl@foxmail.com',
      password: 'test123456'
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response status:', response.status);
    console.log('Response data:', response.data);
    console.log('access_token exists:', !!response.data.access_token);
    console.log('access_token value:', response.data.access_token?.substring(0, 20) + '...');
    
  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Error response:', error.response.data);
    }
  }
}

testLogin();
