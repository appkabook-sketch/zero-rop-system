"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Settings } from "lucide-react";
import { toast } from "sonner";

type Setting = {
  cafeName: string;
  address: string;
  phone: string;
  taxInfo: string;
  serviceChargeEnabled: boolean;
  serviceChargeRate: number;
  defaultDiscountRate: number;
  receiptFooter: string;
};
type User = { id: string; name: string; email: string; role: string; active: boolean };
type Area = { id: string; name: string; tableCount: number };

export function SettingsForm({ setting, users, areas }: { setting: Setting; users: User[]; areas: Area[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  async function submit(formData: FormData) {
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...Object.fromEntries(formData.entries()), serviceChargeEnabled: formData.get("serviceChargeEnabled") === "on" }),
    });
    if (!response.ok) {
      const data = await response.json();
      toast.error(data.message ?? "Ayarlar kaydedilemedi.");
      return;
    }
    toast.success("Ayarlar kaydedildi.");
    startTransition(() => router.refresh());
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[440px_1fr]">
      <form action={submit} className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
        <h1 className="flex items-center gap-2 text-2xl font-black"><Settings className="size-6" /> Ayarlar</h1>
        <div className="mt-5 grid gap-3">
          <Input name="cafeName" label="Kafe adi" defaultValue={setting.cafeName} />
          <Input name="address" label="Adres" defaultValue={setting.address} />
          <Input name="phone" label="Telefon" defaultValue={setting.phone} />
          <Input name="taxInfo" label="Vergi bilgisi" defaultValue={setting.taxInfo} />
          <label className="flex items-center gap-2 text-sm text-slate-300"><input name="serviceChargeEnabled" type="checkbox" defaultChecked={setting.serviceChargeEnabled} /> Servis ucreti aktif</label>
          <div className="grid grid-cols-2 gap-3">
            <Input name="serviceChargeRate" label="Servis %" type="number" step="0.01" defaultValue={setting.serviceChargeRate} />
            <Input name="defaultDiscountRate" label="Varsayilan indirim %" type="number" step="0.01" defaultValue={setting.defaultDiscountRate} />
          </div>
          <label className="text-sm font-semibold text-slate-300">
            Fis alt mesaji
            <textarea name="receiptFooter" defaultValue={setting.receiptFooter} className="mt-1 min-h-20 w-full rounded-lg bg-black/30 p-3 text-white" />
          </label>
          <button className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-400 font-black text-slate-950"><Save className="size-5" /> Kaydet</button>
        </div>
      </form>
      <section className="grid gap-4">
        <div className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
          <h2 className="mb-4 text-2xl font-black">Kullanicilar</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {users.map((user) => (
              <div key={user.id} className="rounded-lg bg-black/20 p-3">
                <p className="font-black">{user.name}</p>
                <p className="text-sm text-slate-400">{user.email}</p>
                <p className="mt-2 text-xs text-amber-300">{roleLabel(user.role)} · {user.active ? "Aktif" : "Pasif"}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/7 p-4 backdrop-blur">
          <h2 className="mb-4 text-2xl font-black">Masa bolgeleri</h2>
          <div className="grid gap-3 md:grid-cols-4">
            {areas.map((area) => (
              <div key={area.id} className="rounded-lg bg-black/20 p-3">
                <p className="font-black">{area.name}</p>
                <p className="text-sm text-slate-400">{area.tableCount} masa</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) {
  const { label, ...inputProps } = props;
  return (
    <label className="text-sm font-semibold text-slate-300">
      {label}
      <input {...inputProps} className="mt-1 h-11 w-full rounded-lg bg-black/30 px-3 text-white" />
    </label>
  );
}

function roleLabel(role: string) {
  return ({ ADMIN: "Admin", CASHIER: "Kasa", WAITER: "Garson" } as Record<string, string>)[role] ?? role;
}
