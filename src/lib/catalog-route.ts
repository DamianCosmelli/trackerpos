import { NextResponse } from "next/server";
import { catalogoNombreSchema } from "@/lib/validation";
import { zodErrorResponse } from "@/lib/api-helpers";
import { requireApiSession } from "@/lib/auth";

interface CatalogRecord {
  id: string;
  nombre: string;
  createdAt: Date;
}

interface CatalogDelegate<T extends CatalogRecord> {
  findMany(args: { orderBy: { nombre: "asc" } }): Promise<T[]>;
  create(args: { data: { nombre: string } }): Promise<T>;
}

interface CatalogUpdateDelegate<T extends CatalogRecord> {
  update(args: { where: { id: string }; data: { nombre: string } }): Promise<T>;
}

interface CatalogDeleteDelegate<T extends CatalogRecord> {
  delete(args: { where: { id: string } }): Promise<T>;
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export function catalogGet<T extends CatalogRecord>(delegate: CatalogDelegate<T>) {
  return async function GET() {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const items = await delegate.findMany({ orderBy: { nombre: "asc" } });
    return NextResponse.json(items);
  };
}

export function catalogPost<T extends CatalogRecord>(delegate: CatalogDelegate<T>) {
  return async function POST(request: Request) {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const body = await request.json();
    const parsed = catalogoNombreSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    try {
      const created = await delegate.create({ data: parsed.data });
      return NextResponse.json(created, { status: 201 });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return NextResponse.json({ error: "Ya existe un valor con ese nombre" }, { status: 409 });
      }
      throw error;
    }
  };
}

export function catalogPatch<T extends CatalogRecord>(delegate: CatalogUpdateDelegate<T>) {
  return async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = catalogoNombreSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    try {
      const updated = await delegate.update({ where: { id }, data: parsed.data });
      return NextResponse.json(updated);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return NextResponse.json({ error: "Ya existe un valor con ese nombre" }, { status: 409 });
      }
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
        return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
      }
      throw error;
    }
  };
}

export function catalogDelete<T extends CatalogRecord>(
  delegate: CatalogDeleteDelegate<T>,
  countReferences: (id: string) => Promise<number>,
) {
  return async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const auth = await requireApiSession();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const references = await countReferences(id);
    if (references > 0) {
      return NextResponse.json(
        { error: "No se puede eliminar porque el registro está siendo usado" },
        { status: 409 },
      );
    }

    try {
      await delegate.delete({ where: { id } });
      return new NextResponse(null, { status: 204 });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
        return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
      }
      throw error;
    }
  };
}
