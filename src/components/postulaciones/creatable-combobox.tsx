"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "cn";
import type { Catalogo } from "@/lib/types";

interface CreatableComboboxProps {
  items: Catalogo[];
  value: string | null;
  onChange: (id: string) => void;
  onCreate: (nombre: string) => Promise<Catalogo>;
  placeholder: string;
  emptyLabel?: string;
}

export function CreatableCombobox({ items, value, onChange, onCreate, placeholder, emptyLabel }: CreatableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);

  const selected = items.find((i) => i.id === value);
  const exactMatch = items.some((i) => i.nombre.toLowerCase() === search.trim().toLowerCase());
  const canCreate = search.trim().length > 0 && !exactMatch;

  async function handleCreate() {
    const nombre = search.trim();
    if (!nombre) return;
    setCreating(true);
    try {
      const created = await onCreate(nombre);
      onChange(created.id);
      setOpen(false);
      setSearch("");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full min-w-0 justify-between font-normal"
          />
        }
      >
        <span className="min-w-0 flex-1 truncate text-left">
          {selected ? selected.nombre : <span className="text-muted-foreground">{emptyLabel ?? placeholder}</span>}
        </span>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-(--anchor-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder={placeholder} value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {items
                .filter((i) => i.nombre.toLowerCase().includes(search.trim().toLowerCase()))
                .map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.id}
                    onSelect={() => {
                      onChange(item.id);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <Check className={cn("size-4", value === item.id ? "opacity-100" : "opacity-0")} />
                    {item.nombre}
                  </CommandItem>
                ))}
              {canCreate && (
                <CommandItem value={`__create__${search}`} onSelect={handleCreate} disabled={creating}>
                  <Plus className="size-4" />
                  Crear &quot;{search.trim()}&quot;
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
