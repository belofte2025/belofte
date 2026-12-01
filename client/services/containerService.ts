import api from "@/lib/api";

/**
 * Prisma names the relation "Supplier" and the API hands the row back
 * untouched, so every read of `supplier` here came back undefined: the
 * Company column on the container list was blank and the offload screens
 * all said "Unknown Supplier". Both spellings are accepted so this keeps
 * working whichever shape the endpoint settles on.
 */
const supplierOf = (c: any) => c?.Supplier ?? c?.supplier ?? null;

export const getContainers = async () => {
  const res = await api.get("/containers");
  return res.data.map((c: any) => ({
    id: c.id,
    number: c.containerNo,
    company: supplierOf(c)?.suppliername ?? "Unknown Supplier",
    supplierCountry: supplierOf(c)?.country ?? "",
    deliveryDate: c.arrivalDate?.slice(0, 10),
    status: c.status,
  }));
};

export const getAllContainers = async () => {
  const res = await api.get("/containers");
  return res.data.map((c: any) => ({
    id: c.id,
    containerNo: c.containerNo,
    arrivalDate: c.arrivalDate,
    year: c.year,
    status: c.status,
    supplier: {
      suppliername: supplierOf(c)?.suppliername || 'Unknown Supplier'
    },
    items: c.items || [],
  }));
};

export const createContainer = async (data: any) => {
  const res = await api.post("/containers", data);
  return res.data;
};

export const markAsShipped = async (id: string) => {
  const res = await api.put(`/containers/${id}/mark-shipped`);
  return res.data;
};

export const markAsArrived = async (id: string) => {
  const res = await api.put(`/containers/${id}/mark-arrived`);
  return res.data;
};

export const receiveWithVerification = async (id: string, nameCorrections: Record<string, string>) => {
  const res = await api.put(`/containers/${id}/receive`, { nameCorrections });
  return res.data;
};

export const markAsReceived = async (id: string) => {
  const res = await api.put(`/containers/${id}/mark-received`);
  return res.data;
};

export const markAsIncomplete = async (id: string) => {
  const res = await api.put(`/containers/${id}/mark-incomplete`);
  return res.data;
};

export const markAsDone = async (id: string) => {
  const res = await api.put(`/containers/${id}/mark-done`);
  return res.data;
};

export const getContainerById = async (id: string) => {
  const res = await api.get(`/containers/${id}`);
  // Callers read container.supplier; the API sends Supplier.
  return { ...res.data, supplier: supplierOf(res.data) };
};
export const deleteContainer = async (id: string) => {
  const res = await api.delete(`/containers/${id}`);
  return res.data;
};

export const updateReceivedQuantities = async (
  containerId: string,
  items: { itemId: string; receivedQty: number }[]
) => {
  const res = await api.put(`/containers/${containerId}/update-quantities`, {
    items,
  });
  return res.data;
};
// services/offloadService.ts
export const submitOffload = async ({
  containerId,
  items,
  isComplete,
}: {
  containerId: string;
  items: any[];
  isComplete: boolean;
}) => {
  return fetch("/api/offload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ containerId, items, isComplete }),
  });
};

export const getContainerItems = async (containerId: string) => {
  try {
    const response = await api.get(`/containers/${containerId}/items`);
    return response.data;
  } catch (error) {
    console.error("Failed to fetch container items:", error);
    throw error;
  }
};

export const saveOffload = async (
  containerId: string,
  items: { id: string; receivedQty: number }[],
  isComplete: boolean
) => {
  const res = await api.post(`/containers/${containerId}/offload`, {
    containerId,
    items,
    isComplete,
  });
  return res.data;
};
export const getOffloadSummary = async (containerId: string) => {
  const res = await api.get(`/containers/${containerId}/summary`);
  return res.data;
};
export const getContainerItemsWithSales = async (containerId: string) => {
  const res = await api.get(
    `/containers/${containerId}/containeritems/withsales`
  );
  return res.data.map((item: any) => ({
    id: item.id,
    itemName: item.itemName,
    receivedQty: item.receivedQty,
    soldQty: item.soldQty,
    remainingQty: item.remainingQty,
    unitPrice: item.unitPrice,
    supplierName: item.supplierName,
    containerNo: item.containerNo,
  }));
};
export const getContainerSalesSummary = async (id: string) => {
  const res = await api.get(`/containers/${id}/containersummary`);
  const data = res.data;

  console.log("Container summary API response:", data);

  // Backend returns "containerItems", not "items"
  const rawItems = data.containerItems ?? data.items ?? [];
  if (!Array.isArray(rawItems)) {
    throw new Error("Missing or invalid items array in response");
  }

  return {
    id: data.id ?? id,
    number: data.containerNo,
    company: data.companyName ?? "Unknown",
    deliveryDate: data.arrivalDate,
    totalSales: data.totalSales ?? 0,
    creditSales: data.creditSales ?? 0,
    cashSales: data.cashSales ?? 0,
    // How much of the credit has actually been collected. Older deployments
    // of the API don't send these, so fall back to treating credit as unpaid,
    // which is what the report showed before.
    creditSettled: data.creditSettled ?? 0,
    creditOutstanding: data.creditOutstanding ?? data.creditSales ?? 0,
    amountCollected: data.amountCollected ?? data.cashSales ?? 0,
    invoiceCounts: {
      paid: data.invoiceCounts?.paid ?? 0,
      partPaid: data.invoiceCounts?.partPaid ?? 0,
      unpaid: data.invoiceCounts?.unpaid ?? 0,
    },
    invoices: Array.isArray(data.invoices)
      ? data.invoices.map((inv: any) => ({
          saleId: inv.saleId,
          invoiceNumber: inv.invoiceNumber ?? null,
          date: inv.date,
          customerName: inv.customerName ?? "Unknown",
          saleType: inv.saleType === "credit" ? "credit" : "cash",
          totalAmount: inv.totalAmount ?? 0,
          deposit: inv.deposit ?? 0,
          settled: inv.settled ?? 0,
          outstanding: inv.outstanding ?? 0,
          status: (inv.status ?? "unpaid") as "paid" | "part-paid" | "unpaid",
        }))
      : [],
    items: rawItems.map((item: any) => ({
      name: item.itemName,
      expected: item.quantity ?? item.expectedQty ?? 0,
      remainingQty: item.remainingQty ?? 0,
      sold: item.soldQty ?? 0,
      unitPrice: item.unitPrice,
      total: item.totalAmount,
    })),
  };
};

export const scanPackingListImage = async (
  file: File
): Promise<{ itemName: string; quantity: number; unitPrice: number }[]> => {
  const formData = new FormData();
  formData.append("image", file);

  const res = await api.post("/containers/scan-packing-list", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return res.data.items;
};
