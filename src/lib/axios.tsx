import axios from "axios";

const BACKEND_URL = import.meta.env.VITE_PUBLIC_BACKEND_URL;

export const instance = axios.create({
    baseURL: BACKEND_URL || "https://api_qa.testing.co.in",
    // withCredentials: true,
});
