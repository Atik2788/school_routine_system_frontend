import axios from 'axios';

const instance = axios.create({
    baseURL: 'http://localhost:5000/api', // আপনার ব্যাকএন্ড পোর্ট
});

export default instance;