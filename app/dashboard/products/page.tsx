'use client'

import { useState, Suspense, useRef } from 'react'
import useSWR from 'swr'
import { useAuth, getAuthHeaders } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useLanguage } from '@/contexts/language-context'
import { Upload, FileSpreadsheet, CheckCircle, XCircle, Loader2, Plus, Search, Package, Edit, Trash2 } from 'lucide-react'

interface Product {
  id: string
  vendorId: string
  name: string
  description: string
  price: number
  currency: string
  category: string
  subCategory: string
  status: string
  certified: boolean
  attributes: Record<string, any>
  stock: number
  createdAt: string
  sku?: string
  categoryId?: string
  originCountry?: string
}

interface Vendor {
  id: string
  name: string
  type: string
}

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function DashboardProductsPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const { t } = useLanguage()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', stock: '', sku: '', categoryId: '', originCountry: 'TH',
  })

  const { data, error, isLoading, mutate } = useSWR(
    isAuthenticated ? '/api/products' : null,
    fetcher,
    {
      dedupingInterval: 5000,
      focusThrottleInterval: 30000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    }
  )

  const products: Product[] = data?.products || []

  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ success: boolean; imported?: number; total?: number; error?: string } | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImport = async (file: File) => {
    if (!file) return
    setImporting(true)
    setImportResult(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/products/import', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      })
      const data = await res.json()
      setImportResult(data)
      if (res.ok) mutate()
    } catch {
      setImportResult({ success: false, error: 'Upload failed' })
    } finally {
      setImporting(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleImport(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const headers = getAuthHeaders()
      const url = editingId ? `/api/products/${editingId}` : '/api/products'
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify({ ...formData, price: parseFloat(formData.price), stock: parseInt(formData.stock) || 0 }),
      })
      if (res.ok) {
        setShowForm(false)
        setEditingId(null)
        setFormData({ name: '', description: '', price: '', stock: '', sku: '', categoryId: '', originCountry: 'TH' })
        mutate()
      }
    } catch (err) {
      console.error('Error saving product:', err)
    }
  }

  const handleEdit = (product: Product) => {
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      stock: product.stock.toString(),
      sku: product.sku || '',
      categoryId: product.categoryId || '',
      originCountry: product.originCountry || 'TH',
    })
    setEditingId(product.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product?')) return
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE', headers: getAuthHeaders() })
      if (res.ok) mutate()
    } catch (err) {
      console.error('Error deleting product:', err)
    }
  }

  const filtered = products.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase())
  )

  const canManage = user?.role === 'VENDOR' || user?.role === 'SUPER_ADMIN'

  if (authLoading || isLoading) {
    return (
      <Suspense fallback={null}>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-24" />
          </div>
          <Skeleton className="h-8 w-64" />
          <Card>
            <CardContent className="p-4 space-y-3">
              {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </CardContent>
          </Card>
        </div>
      </Suspense>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-semibold">{t.products}</h1>
        {canManage && (
          <Button onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData({ name: '', description: '', price: '', stock: '', sku: '', categoryId: '', originCountry: 'TH' }) }}>
            <Plus className="mr-2 size-4" />
            {showForm ? 'Cancel' : editingId ? 'Edit Product' : 'Add Product'}
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {canManage && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport(f); e.target.value = '' }}
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={importing}>
              {importing ? <Loader2 className="size-4 mr-1 animate-spin" /> : <Upload className="size-4 mr-1" />}
              Import CSV/Excel
            </Button>
          </>
        )}
      </div>

      {importResult && (
        <Card className={importResult.success ? 'border-green-500/50 bg-green-50/50 dark:bg-green-500/5' : 'border-red-500/50 bg-red-50/50 dark:bg-red-500/5'}>
          <CardContent className="flex items-center gap-3 py-3">
            {importResult.success ? (
              <CheckCircle className="size-5 text-green-500 shrink-0" />
            ) : (
              <XCircle className="size-5 text-red-500 shrink-0" />
            )}
            <p className="text-sm">
              {importResult.success
                ? `Imported ${importResult.imported} of ${importResult.total} products.`
                : importResult.error || 'Import failed.'}
            </p>
          </CardContent>
        </Card>
      )}

      {dragOver && (
        <div
          className="border-2 border-dashed border-primary/50 rounded-lg p-12 text-center"
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDragOver(false)}
        >
          <FileSpreadsheet className="size-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm font-medium">Drop your CSV or Excel file here</p>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-center py-4 text-sm text-destructive">
          Failed to load products. Please try again.
        </div>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? 'Edit Product' : 'New Product'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Name *</label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">SKU</label>
                <Input value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Price *</label>
                <Input type="number" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Stock</label>
                <Input type="number" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-sm font-medium">Description</label>
                <textarea
                  className="h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs resize-none focus:border-ring focus:outline-none focus:ring-[3px] focus:ring-ring/50"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Origin Country</label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm focus:border-ring focus:outline-none focus:ring-[3px] focus:ring-ring/50"
                  value={formData.originCountry}
                  onChange={(e) => setFormData({ ...formData, originCountry: e.target.value })}
                >
                  {['TH', 'ID', 'MY', 'SG', 'VN', 'PH', 'MM', 'KH', 'LA', 'BN'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">{editingId ? 'Save Changes' : 'Create Product'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Products ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground">
              <Package className="size-8 mb-2 text-muted-foreground/30" />
              <p>No products found.</p>
              {search && <p className="text-xs mt-1">Try a different search term</p>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">SKU</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {canManage && <th className="px-4 py-3 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => (
                    <tr key={product.id} className="border-b last:border-0 hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-3 font-medium">{product.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{product.sku || '-'}</td>
                      <td className="px-4 py-3">{product.currency || 'THB'} {product.price?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-muted-foreground">{product.stock}</td>
                      <td className="px-4 py-3">
                        <Badge variant={product.status === 'ACTIVE' ? 'success' : 'secondary'}>
                          {product.status === 'ACTIVE' ? '● Active' : product.status}
                        </Badge>
                      </td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(product)}>Edit</Button>
                            <Button variant="destructive" size="sm" onClick={() => handleDelete(product.id)}>Delete</Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
