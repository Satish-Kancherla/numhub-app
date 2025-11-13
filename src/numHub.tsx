"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./components/ui/alert-dialog";
import { Input } from "./components/ui/input";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./components/ui/command";
import { toast } from "sonner";
import { instance } from "./lib/axios";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader, Search } from "lucide-react";
import { useDebounce } from "./useDebounce";

interface OrderStatus {
    id: string;
    name: string;
    value: string;
}

interface Order {
    id: string;
    orderNumber: string;
    status: {
        id: string;
        name: string;
        value: string;
    };
}

const startsWithSpace = (s: string) => /^\s/.test(s || "");

const formschema = z.object({
    orderNumber: z
        .string()
        .min(1, "Order number is required")
        .max(55, "Order number must be at most 55 characters")
        .refine((v) => !startsWithSpace(v), { message: "Order number cannot start with a space" }),
    value: z.string().min(1, "Order status is required"),
});

type FormValues = z.infer<typeof formschema>;

export default function NumHubForm() {
    const [statuses, setStatuses] = useState<OrderStatus[]>([]);
    const [loadingStatuses, setLoadingStatuses] = useState(true);
    const [ordNumbers, setOrdNumbers] = useState<Order[]>([]);
    const [loadingOrders, setLoadingOrders] = useState(true);
    const [updateDialog, setUpdateDialog] = useState(false);
    const [openOrderPicker, setOpenOrderPicker] = useState(false);
    const [query, setQuery] = useState("");

    const {
        register,
        formState: { errors, isSubmitting },
        setValue,
        reset,
        watch,
        trigger,
        handleSubmit,
    } = useForm<FormValues>({
        resolver: zodResolver(formschema),
        defaultValues: {
            orderNumber: "",
            value: "",
        },
    });

    // const orderNumberValue = watch("orderNumber");
    const debouncedQuery = useDebounce(query, 500);

    // Fetch order statuses
    useEffect(() => {
        const fetchStatuses = async () => {
            try {
                const response = await instance.get(`/api/orders/statuses`);
                const data = response.data;
                if (data.success) setStatuses(data.data);
                else toast.error("Failed to load order statuses");
            } catch {
                toast.error("Failed to load order statuses");
            } finally {
                setLoadingStatuses(false);
            }
        };
        fetchStatuses();
    }, []);

    // Fetch orders
    const fetchOrders = async () => {
        try {
            const response = await instance.get(`/api/orders`, { params: { query: query } });
            const data = response.data;
            if (data.success) setOrdNumbers(data.data);
            else toast.error("Failed to load orders");
        } catch {
            toast.error("Failed to load orders");
        } finally {
            setLoadingOrders(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, [debouncedQuery]);

    const handleConfirmUpdate = async (data: FormValues) => {
        const orderdetails = ordNumbers.find((o) => o.orderNumber === data.orderNumber);
        if (!orderdetails) {
            toast.error("Order not found");
            setUpdateDialog(false);
            return;
        }

        try {
            const response = await instance.put(`/api/orders/${orderdetails.id}`, data);
            if (response.data.success) {
                toast.success("Order updated successfully!");
                reset();

                // Fetch orders again after successful update
                await fetchOrders();
            } else {
                toast.error(response.data?.message || "Failed to update order");
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to update order");
        } finally {
            setUpdateDialog(false);
        }
    };

    const handleUpdateClick = async () => {
        const isValid = await trigger();
        if (!isValid) return toast.error("Please fill in all required fields before updating");
        setUpdateDialog(true);
    };

    // Auto-fill status when order is chosen
    // useEffect(() => {
    //     const match = ordNumbers.find((o) => o.orderNumber === orderNumberValue);
    //     if (match) {
    //         setValue("value", match.status.value);
    //         trigger("value");
    //     }
    // }, [orderNumberValue, ordNumbers, setValue, trigger]);

    return (
        <div className="flex items-center justify-center">
            <Card className="w-full max-w-lg shadow-lg">
                <CardHeader>
                    <CardTitle className="flex justify-center text-xl font-semibold">Order Updation</CardTitle>
                </CardHeader>

                <CardContent>
                    <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Order Number Field */}
                            <div>
                                <label className="text-sm font-semibold text-foreground mb-2 block">
                                    Order Number<span className="text-red-500">*</span>
                                </label>

                                <div className="relative">
                                    <Input
                                        readOnly
                                        {...register("orderNumber")}
                                        placeholder="Select order number..."
                                        className="w-full cursor-pointer text-sm pr-10"
                                        onClick={() => setOpenOrderPicker(true)}
                                    />
                                    <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setOpenOrderPicker(true)}>
                                        <Search className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                </div>

                                {errors.orderNumber && <p className="text-red-500 text-xs mt-1">{errors.orderNumber.message}</p>}
                            </div>

                            {/* Order Status */}
                            <div>
                                <label className="text-sm font-semibold text-foreground mb-2 block">
                                    Order Status<span className="text-red-500">*</span>
                                </label>
                                <Select onValueChange={(v) => setValue("value", v)} value={watch("value")} disabled={isSubmitting || loadingStatuses}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder={loadingStatuses ? "Loading..." : "Select status..."} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statuses.map((status) => (
                                            <SelectItem key={status.id} value={status.value}>
                                                {status.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.value && <p className="text-red-500 text-xs mt-1">{errors.value.message}</p>}
                            </div>
                        </div>

                        {/* Submit */}
                        <Button type="button" onClick={handleUpdateClick} className="w-full bg-blue-700 hover:bg-blue-600 cursor-pointer" disabled={isSubmitting}>
                            Update Order
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <CommandDialog open={openOrderPicker} onOpenChange={setOpenOrderPicker}>
                <Command>
                    <CommandInput
                        placeholder="Search order number..."
                        onValueChange={(value) => {
                            setQuery(value);
                        }}
                        value={query}
                    />
                    <CommandList>
                        <CommandEmpty>{loadingOrders ? "Loading orders..." : "No orders found."}</CommandEmpty>
                        <CommandGroup heading="Order number">
                            {ordNumbers.map((order) => (
                                <CommandItem
                                    key={order.id}
                                    onSelect={() => {
                                        setValue("orderNumber", order.orderNumber);
                                        setValue("value", order.status.value);
                                        trigger();
                                        setOpenOrderPicker(false);
                                    }}
                                >
                                    {order.orderNumber}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </CommandDialog>

            {/* Confirmation Dialog */}
            <AlertDialog open={updateDialog} onOpenChange={setUpdateDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to update this order?</AlertDialogTitle>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleSubmit(handleConfirmUpdate)} disabled={isSubmitting} className="bg-blue-700 text-white hover:bg-blue-600 cursor-pointer gap-2">
                            {isSubmitting ? (
                                <>
                                    <Loader className="h-4 w-4 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                <>Confirm</>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
