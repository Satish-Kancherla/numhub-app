// import NumHubForm from "./numHub";
import { Toaster } from "sonner";
import NumHubForm from "./numHub";

export default function App() {
    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto py-8 px-4">
                <div className="flex justify-center mb-10">
                    <img src="/NumHub-Pic.jpeg" alt="NumHub - Number Management Since 1986" width={300} height={80} className="max-w-md" />
                </div>
                <NumHubForm />
                <Toaster />
            </div>
        </main>
    );
}
