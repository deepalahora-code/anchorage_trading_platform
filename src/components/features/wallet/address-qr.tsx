"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

type AddressQRProps = {
  address: string;
};

export function AddressQR({ address }: AddressQRProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    let mounted = true;

    const generate = async () => {
      const url = await QRCode.toDataURL(address, {
        width: 220,
        margin: 1
      });

      if (mounted) {
        setQrDataUrl(url);
      }
    };

    void generate();

    return () => {
      mounted = false;
    };
  }, [address]);

  return (
    <div className="flex flex-col items-center rounded-lg border border-border bg-primary-900 p-4">
      <div className="rounded-md bg-white p-2">
        {qrDataUrl ? (
          <Image alt="Wallet Address QR" className="h-[220px] w-[220px]" height={220} src={qrDataUrl} unoptimized width={220} />
        ) : null}
      </div>
      <p className="mt-3 max-w-[260px] break-all text-center text-xs text-muted">{address}</p>
    </div>
  );
}
