import React, { useState, useMemo, useEffect } from 'react';
import Sidebar from '../Components/Sidebar';
import {
  Bell,
  Search,
  Plus,
  Phone,
  MapPin,
  X,
  Edit2,
  Trash2,
  Download,
  Upload,
  FileText,
  Image as ImageIcon,
  Activity,
  ArrowLeftRight
} from 'lucide-react';
import {
  getStoredCitas,
  saveStoredCitas,
  EVENT_FISIOTERAPIA_UPDATED,
  type CitaFisioterapia
} from '../Fisioterapia/fisioterapiaStorage';

interface BeneficiariosProps {
  onLogout: () => void;
  onNavigate: (view: string) => void;
  initialOpenForm?: boolean;
  onClearInitialAction?: () => void;
}

interface Beneficiario {
  id_beneficiario: number;
  nombre_completo: string;
  identificacion: string;
  telefono: string;
  correo: string;
  direccion: string;
  fecha_registro: string;
  identificacion_archivo_nombre?: string;
  identificacion_archivo_tipo?: string;
  identificacion_archivo_url?: string;
}
interface ArchivoIdentificacion {
  nombre: string;
  tipo: string;
  url: string;
  
}
const TEMP_IDENTIFICACION_URL = '/src/assets/logo.png';
const TEMP_IDENTIFICACION_NOMBRE = 'identificacion-temporal.png';
const TEMP_IDENTIFICACION_TIPO = 'image/png';

const Beneficiarios: React.FC<BeneficiariosProps> = ({ 
  onLogout, 
  onNavigate,
  initialOpenForm,
  onClearInitialAction
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiario | null>(null);
  const [beneficiariosData, setBeneficiariosData] = useState<Beneficiario[]>([]);
  const [prestamosData, setPrestamosData] = useState<any[]>([]);
  const [fisioterapiaData, setFisioterapiaData] = useState<CitaFisioterapia[]>(() => getStoredCitas());
  const [historialTab, setHistorialTab] = useState<'prestamos' | 'fisioterapia'>('prestamos');

  // Form states
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [identificacion, setIdentificacion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [archivoIdentificacion, setArchivoIdentificacion] = useState<ArchivoIdentificacion | null>(null);

  

  const fetchBeneficiarios = async () => {
    try {
      const response = await fetch('http://localhost:3000/beneficiarios', { credentials: 'include' });
      const data = await response.json();
      setBeneficiariosData(data);
    } catch (error) {
      console.error('Error al obtener beneficiarios:', error);
    }
  };

  const fetchPrestamos = async () => {
    try {
      const response = await fetch('http://localhost:3000/prestamos', { credentials: 'include' });
      const data = await response.json();
      setPrestamosData(data);
    } catch (error) {
      console.error('Error al obtener préstamos:', error);
    }
  };

  const fetchFisioterapia = async () => {
    try {
      const response = await fetch('http://localhost:3000/fisioterapia', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        setFisioterapiaData(data);
        saveStoredCitas(data);
      }
    } catch (error) {
      console.warn('Error al obtener citas de fisioterapia:', error);
    }
  };

  useEffect(() => {
    fetchBeneficiarios();
    fetchPrestamos();
    fetchFisioterapia();

    const handleFisioUpdate = () => {
      setFisioterapiaData(getStoredCitas());
    };

    window.addEventListener(EVENT_FISIOTERAPIA_UPDATED, handleFisioUpdate);
    window.addEventListener('storage', handleFisioUpdate);

    return () => {
      window.removeEventListener(EVENT_FISIOTERAPIA_UPDATED, handleFisioUpdate);
      window.removeEventListener('storage', handleFisioUpdate);
    };
  }, []);

  const handleOpenNewModal = () => {
    setEditingId(null);
    setNombreCompleto('');
    setIdentificacion('');
    setTelefono('');
    setCorreo('');
    setDireccion('');
    setArchivoIdentificacion(null);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (initialOpenForm) {
      handleOpenNewModal();
      if (onClearInitialAction) {
        onClearInitialAction();
      }
    }
  }, [initialOpenForm, onClearInitialAction]);

  const handleEdit = (beneficiario: Beneficiario, e: React.MouseEvent) => {
  e.stopPropagation();
  setEditingId(beneficiario.id_beneficiario);
  setNombreCompleto(beneficiario.nombre_completo || '');
  setIdentificacion(beneficiario.identificacion || '');
  setTelefono(beneficiario.telefono || '');
  setCorreo(beneficiario.correo || '');
  setDireccion(beneficiario.direccion || '');

  setArchivoIdentificacion(
    beneficiario.identificacion_archivo_url
      ? {
          nombre: beneficiario.identificacion_archivo_nombre || 'Identificación oficial',
          tipo: beneficiario.identificacion_archivo_tipo || 'application/pdf',
          url: beneficiario.identificacion_archivo_url
        }
      : null
  );

  setIsModalOpen(true);
};

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('¿Estás seguro de eliminar este beneficiario?')) return;
    
    try {
      const res = await fetch(`http://localhost:3000/beneficiarios/${id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) {
        fetchBeneficiarios();
      } else {
        const data = await res.json();
        alert(data.error || 'Error al eliminar');
      }
    } catch (error) {
      alert('Error de red al intentar eliminar.');
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Nombre', 'Identificacion', 'Telefono', 'Correo', 'Direccion', 'Fecha de Registro'];
    const csvContent = [
      headers.join(','),
      ...beneficiariosData.map((b) => 
        [
          b.id_beneficiario,
          `"${b.nombre_completo || ''}"`,
          `"${b.identificacion || ''}"`,
          `"${b.telefono || ''}"`,
          `"${b.correo || ''}"`,
          `"${b.direccion || ''}"`,
          new Date(b.fecha_registro).toLocaleDateString('es-MX')
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `directorio_beneficiarios_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const handleIdentificacionFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];

  if (!file) return;

  const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];

  if (!allowedTypes.includes(file.type)) {
    alert('Solo se permiten archivos PDF, PNG, JPG o JPEG.');
    return;
  }

  const maxSizeMB = 5;
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  if (file.size > maxSizeBytes) {
    alert(`El archivo no debe pesar más de ${maxSizeMB} MB.`);
    return;
  }

  const reader = new FileReader();

  reader.onloadend = () => {
    setArchivoIdentificacion({
      nombre: file.name,
      tipo: file.type,
      url: reader.result as string
    });
  };

  reader.readAsDataURL(file);
};

const handleRemoveIdentificacionFile = () => {
  setArchivoIdentificacion(null);
};

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validaciones de formato en Frontend
    const phoneRegex = /^[0-9+\-\s()]+$/;
    if (telefono && !phoneRegex.test(telefono)) {
      alert('El teléfono solo puede contener números y los símbolos + - ( )');
      return;
    }

    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      alert('Por favor, ingresa un correo electrónico válido con el símbolo "@" y un dominio');
      return;
    }

    try {
      const url = editingId 
        ? `http://localhost:3000/beneficiarios/${editingId}`
        : 'http://localhost:3000/beneficiarios';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          nombre_completo: nombreCompleto,
          identificacion,
          telefono,
          correo,
          direccion,
          identificacion_archivo_nombre: archivoIdentificacion?.nombre || null,
          identificacion_archivo_tipo: archivoIdentificacion?.tipo || null,
          identificacion_archivo_url: archivoIdentificacion?.url || null
        })
      });
      if (res.ok) {
        setIsModalOpen(false);
setEditingId(null);
setNombreCompleto('');
setIdentificacion('');
setTelefono('');
setCorreo('');
setDireccion('');
setArchivoIdentificacion(null);
fetchBeneficiarios();
      } else {
        const errorData = await res.json();
        alert('Error: ' + (errorData.error || 'Error desconocido'));
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error de conexión');
    }
  };

  const filteredBeneficiarios = useMemo(() => {
    return beneficiariosData.filter((item) => {
      const term = searchTerm.toLowerCase();
      return (
        (item.nombre_completo && item.nombre_completo.toLowerCase().includes(term)) ||
        (item.telefono && item.telefono.toLowerCase().includes(term)) ||
        (item.direccion && item.direccion.toLowerCase().includes(term)) ||
        (item.identificacion && item.identificacion.toLowerCase().includes(term))
      );
    });
  }, [searchTerm, beneficiariosData]);

  const getIdentificacionPreview = (beneficiario: Beneficiario) => {
  return beneficiario.identificacion_archivo_url || TEMP_IDENTIFICACION_URL;
};

const getIdentificacionNombre = (beneficiario: Beneficiario) => {
  return beneficiario.identificacion_archivo_nombre || TEMP_IDENTIFICACION_NOMBRE;
};

const getIdentificacionTipo = (beneficiario: Beneficiario) => {
  return beneficiario.identificacion_archivo_tipo || TEMP_IDENTIFICACION_TIPO;
};

  return (
    <div className="flex h-screen bg-[#f3f4f6] font-sans relative overflow-hidden text-slate-900">
      {/* Sidebar */}
      <Sidebar
  activeView="beneficiarios"
  onNavigate={onNavigate}
  onLogout={onLogout}
/>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-20 bg-white border-b border-slate-100 flex items-center justify-between px-10">
          <h1 className="text-lg font-bold text-slate-800 tracking-tight">
            Sistema de Control de Inventarios
          </h1>
          <button className="relative p-2 text-slate-400 hover:text-slate-600 transition-colors">
            <Bell size={22} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
          </button>
        </header>

        <div className="p-10 space-y-8">
          {/* Header Section */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Beneficiarios</h2>
              <p className="text-slate-500 font-medium mt-1">
                Gestión de personas que reciben aparatos ortopédicos
              </p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleExportCSV}
                className="bg-white hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 border border-slate-200 shadow-sm transition-all active:scale-[0.98]"
              >
                <Download size={20} strokeWidth={2.5} className="text-slate-400" />
                <span>Exportar CSV</span>
              </button>
              <button
                onClick={handleOpenNewModal}
                className="bg-[#5ba4c7] hover:bg-[#4a8ba9] text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-[#5ba4c7]/30 transition-all active:scale-[0.98]"
              >
                <Plus size={20} strokeWidth={2.5} />
                <span>Nuevo Beneficiario</span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Buscar beneficiario por nombre o identificación..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/5 focus:border-[#5ba4c7] transition-all"
              />
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 md:grid-cols-2 gap-6">
            {filteredBeneficiarios.length > 0 ? (
              filteredBeneficiarios.map((beneficiario) => {
                const iniciales = beneficiario.nombre_completo
                  ? beneficiario.nombre_completo.split(' ').map((n) => n[0]).slice(0, 2).join('')
                  : 'N/A';
                  
                const isMoroso = prestamosData.some(p => 
                  p.id_beneficiario === beneficiario.id_beneficiario && 
                  p.estado_prestamo === 'Activo' && 
                  new Date(p.fecha_limite_devolucion) < new Date()
                );

                return (
                  <div
                    key={beneficiario.id_beneficiario}
                    onClick={() => setSelectedBeneficiary(beneficiario)}
                    className="bg-white rounded-[28px] border border-slate-100 shadow-sm p-5 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <div className="flex items-start justify-between mb-5">
                      <div className="w-11 h-11 rounded-full bg-[#5ba4c7]/10 flex items-center justify-center text-[#5ba4c7] font-bold text-sm">
                        {iniciales}
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={(e) => handleEdit(beneficiario, e)}
                          className="p-1.5 text-slate-400 hover:text-[#5ba4c7] hover:bg-[#5ba4c7]/10 rounded-lg transition-colors"
                          title="Editar beneficiario"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={(e) => handleDelete(beneficiario.id_beneficiario, e)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Eliminar beneficiario"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mb-4 group-hover:text-[#5ba4c7] transition-colors flex items-center gap-2">
                      {beneficiario.nombre_completo}
                      {isMoroso && (
                        <span className="flex h-3 w-3 relative" title="Tiene un préstamo vencido">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                        </span>
                      )}
                    </h3>

                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-slate-500 text-sm font-medium">
                        <Phone size={16} className="text-[#5ba4c7]" />
                        <span>{beneficiario.telefono || 'Sin teléfono'}</span>
                      </div>

                      <div className="flex items-start gap-3 text-slate-500 text-sm font-medium">
                        <MapPin size={16} className="text-[#5ba4c7] mt-0.5" />
                        <span className="line-clamp-2">{beneficiario.direccion || 'Sin dirección'}</span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-400 font-medium">
                      Registrado: {new Date(beneficiario.fecha_registro).toLocaleDateString('es-MX')}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full bg-white rounded-[32px] border border-slate-100 shadow-sm p-16 text-center">
                <p className="text-slate-900 font-bold text-lg">No se encontraron beneficiarios</p>
                <p className="text-slate-500 text-sm font-medium mt-2">
                  Intenta buscar con otro nombre o dato relacionado
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modal Nuevo Beneficiario */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          ></div>

          <div className="relative bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">{editingId ? 'Editar Beneficiario' : 'Nuevo Beneficiario'}</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            <form
              className="p-8 space-y-6"
              onSubmit={handleRegister}
            >
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 ml-1">Nombre completo</label>
                <input
                  type="text"
                  placeholder="Ej: María González García"
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all placeholder:text-slate-400"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  required
                />
              </div>

          <div className="grid grid-cols-2 gap-6">
  <div className="space-y-3">
    <label className="text-sm font-bold text-slate-700 ml-1">
      Identificación
    </label>

    <input
      type="text"
      placeholder="DNI / CURP / INE"
      className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all placeholder:text-slate-400"
      value={identificacion}
      onChange={(e) => setIdentificacion(e.target.value)}
      required
    />
  </div>

  <div className="space-y-2">
    <label className="text-sm font-bold text-slate-700 ml-1">
      Teléfono
    </label>

    <input
      type="tel"
      placeholder="555-1234-5678"
      className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all placeholder:text-slate-400"
      value={telefono}
      onChange={(e) => setTelefono(e.target.value)}
      pattern="[0-9+\-\s()]+"
      title="Solo se permiten números, espacios y los símbolos + - ( )"
      required
    />
  </div>

  <div className="space-y-3 col-span-2">
    <label className="text-sm font-bold text-slate-700 ml-1">
      Archivo de identificación oficial
    </label>

    <label className="flex items-center gap-3 px-4 py-3 bg-slate-50 border-2 border-dashed border-[#5ba4c7]/40 rounded-2xl cursor-pointer hover:bg-[#e9f8fb] hover:border-[#5ba4c7] transition-all">
      <div className="w-10 h-10 rounded-xl bg-[#5ba4c7]/10 text-[#5ba4c7] flex items-center justify-center shrink-0">
        <Upload size={20} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-800">
          Cargar identificación
        </p>
        <p className="text-xs text-slate-500 font-medium">
          PDF, PNG, JPG o JPEG
        </p>
      </div>

      <input
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/jpg"
        onChange={handleIdentificacionFileUpload}
        className="hidden"
      />
    </label>

    {archivoIdentificacion && (
      <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#5ba4c7]/10 text-[#5ba4c7] flex items-center justify-center shrink-0">
            {archivoIdentificacion.tipo === 'application/pdf' ? (
              <FileText size={20} />
            ) : (
              <ImageIcon size={20} />
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">
              {archivoIdentificacion.nombre}
            </p>
            <p className="text-xs text-slate-500 font-medium">
              {archivoIdentificacion.tipo === 'application/pdf'
                ? 'Documento PDF'
                : 'Imagen'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRemoveIdentificacionFile}
          className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
          title="Quitar archivo"
        >
          <X size={18} />
        </button>
      </div>
    )}
  </div>

  <div className="space-y-2 col-span-2">
    <label className="text-sm font-bold text-slate-700 ml-1">
      Correo electrónico
    </label>

    <input
      type="email"
      placeholder="correo@ejemplo.com"
      className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all placeholder:text-slate-400"
      value={correo}
      onChange={(e) => setCorreo(e.target.value)}
    />
  </div>
</div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 ml-1">Dirección</label>
                <input
                  type="text"
                  placeholder="Calle, número, colonia, ciudad"
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all placeholder:text-slate-400"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-8 py-3.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-2xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-8 py-3.5 text-sm font-bold text-white bg-[#5ba4c7] hover:bg-[#4a8ba9] rounded-2xl shadow-lg shadow-[#5ba4c7]/30 transition-all active:scale-[0.98]"
                >
                  {editingId ? 'Actualizar Beneficiario' : 'Guardar Beneficiario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

     {/* Modal Detalle */}
{/* Modal Detalle */}
{selectedBeneficiary && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-6">
    <div
      className="absolute inset-0"
      onClick={() => setSelectedBeneficiary(null)}
    ></div>

    <div className="relative bg-white w-full max-w-6xl h-[86vh] rounded-[34px] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col">
      
      {/* Header */}
      <div className="shrink-0 px-8 py-6 border-b border-[#9bd8ea]/50 flex items-center justify-between bg-[#effcff]">
        <div>
          <h3 className="text-2xl font-black text-slate-900">
            Detalle del Beneficiario
          </h3>
          <p className="text-sm text-slate-600 font-medium mt-1">
            Información general, identificación oficial e historial de préstamos
          </p>
        </div>

        <button
          onClick={() => setSelectedBeneficiary(null)}
          className="w-11 h-11 rounded-2xl bg-white border border-slate-100 text-slate-500 hover:text-[#5ba4c7] hover:border-[#5ba4c7]/40 hover:bg-[#f8fdfe] transition-all flex items-center justify-center shadow-sm"
          title="Cerrar"
        >
          <X size={24} />
        </button>
      </div>

      {/* Contenido */}
      <div className="flex-1 min-h-0 overflow-hidden p-7 bg-[#f8fdfe]">
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-7 h-full min-h-0">
          
          {/* Columna izquierda */}
          <div className="space-y-6 overflow-y-auto pr-2">
            
            {/* Tarjeta del beneficiario */}
            <div className="bg-white border border-[#9bd8ea]/70 rounded-[30px] p-6 shadow-md shadow-[#5ba4c7]/10">
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-full bg-[#5ba4c7]/15 flex items-center justify-center text-[#5ba4c7] font-black text-xl shrink-0">
                  {selectedBeneficiary.nombre_completo
                    ? selectedBeneficiary.nombre_completo.split(' ').map((n) => n[0]).slice(0, 2).join('')
                    : 'N/A'}
                </div>

                <div className="min-w-0 pt-1">
                  <h4 className="text-2xl font-black text-slate-900 leading-tight">
                    {selectedBeneficiary.nombre_completo}
                  </h4>

                  <p className="text-xs text-slate-500 font-bold mt-2 break-all">
                    ID: {selectedBeneficiary.identificacion}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3 text-slate-700 text-sm font-bold">
                  <div className="w-9 h-9 rounded-xl bg-[#5ba4c7]/10 flex items-center justify-center">
                    <Phone size={17} className="text-[#5ba4c7]" />
                  </div>
                  <span>{selectedBeneficiary.telefono || 'N/A'}</span>
                </div>

                <div className="flex items-start gap-3 text-slate-700 text-sm font-bold">
                  <div className="w-9 h-9 rounded-xl bg-[#5ba4c7]/10 flex items-center justify-center shrink-0">
                    <MapPin size={17} className="text-[#5ba4c7]" />
                  </div>
                  <span className="leading-relaxed">{selectedBeneficiary.direccion || 'N/A'}</span>
                </div>

                <div className="bg-[#f1fbfe] border border-[#9bd8ea]/60 rounded-2xl p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-[#5ba4c7] mb-2">
                    Correo electrónico
                  </p>
                  <p className="text-sm font-bold text-slate-800 break-all">
                    {selectedBeneficiary.correo || 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* Identificación oficial */}
            <div className="bg-white border border-[#9bd8ea]/70 rounded-[30px] p-6 shadow-md shadow-[#5ba4c7]/10">
              <div className="flex items-center justify-between mb-5">
                <h5 className="text-xl font-black text-slate-900">
                  Identificación Oficial
                </h5>
              </div>

              <div className="bg-[#f1fbfe] border border-[#9bd8ea]/70 rounded-3xl h-60 flex items-center justify-center overflow-hidden mb-5">
                {getIdentificacionTipo(selectedBeneficiary) === 'application/pdf' ? (
                  <div className="flex flex-col items-center justify-center text-[#5ba4c7] gap-3">
                    <FileText size={58} />
                    <span className="text-sm font-black text-slate-500">
                      Vista previa PDF
                    </span>
                  </div>
                ) : (
                  <img
                    src={getIdentificacionPreview(selectedBeneficiary)}
                    alt="Vista previa de identificación oficial"
                    className="w-full h-full object-contain p-4"
                  />
                )}
              </div>

              <div className="flex items-center gap-3 bg-[#f8fdfe] border border-[#9bd8ea]/60 rounded-2xl p-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#5ba4c7]/10 text-[#5ba4c7] flex items-center justify-center shrink-0">
                  {getIdentificacionTipo(selectedBeneficiary) === 'application/pdf' ? (
                    <FileText size={24} />
                  ) : (
                    <ImageIcon size={24} />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900 truncate">
                    {getIdentificacionNombre(selectedBeneficiary)}
                  </p>
                  <p className="text-xs text-slate-500 font-bold mt-0.5">
                    {getIdentificacionTipo(selectedBeneficiary) === 'application/pdf'
                      ? 'Documento PDF'
                      : 'Imagen de identificación'}
                  </p>
                </div>
              </div>

              {!selectedBeneficiary.identificacion_archivo_url && (
                <p className="text-xs text-slate-500 font-medium mb-4 leading-relaxed">
                  Vista previa temporal usando el logotipo del sistema. Después se reemplazará por el archivo real desde la base de datos.
                </p>
              )}

              <a
                href={getIdentificacionPreview(selectedBeneficiary)}
                download={getIdentificacionNombre(selectedBeneficiary)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#5ba4c7] hover:bg-[#4a8ba9] text-white text-sm font-black shadow-lg shadow-[#5ba4c7]/30 transition-all active:scale-[0.98]"
              >
                <Download size={19} />
                Descargar identificación
              </a>
            </div>
          </div>

          {/* Columna derecha */}
          <div className="space-y-6 min-h-0 overflow-y-auto pr-2">
            
            {/* Información de registro */}
            <div className="bg-white border border-[#9bd8ea]/70 rounded-[30px] p-6 shadow-md shadow-[#5ba4c7]/10">
              <h5 className="text-xl font-black text-slate-900 mb-5">
                Información de Registro
              </h5>

              <div className="bg-[#f1fbfe] border border-[#9bd8ea]/60 rounded-2xl p-5">
                <p className="text-sm font-bold text-slate-600">
                  Fecha de alta:
                  <span className="font-black text-slate-900 ml-1">
                    {new Date(selectedBeneficiary.fecha_registro).toLocaleString('es-MX')}
                  </span>
                </p>
              </div>
            </div>

            {/* Pestañas para alternar entre Préstamos y Fisioterapia */}
            <div className="flex items-center gap-2 bg-white/80 p-1.5 rounded-2xl border border-[#9bd8ea]/60">
              <button
                type="button"
                onClick={() => setHistorialTab('prestamos')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-black text-xs transition-all ${
                  historialTab === 'prestamos'
                    ? 'bg-[#5ba4c7] text-white shadow-md shadow-[#5ba4c7]/20'
                    : 'text-slate-600 hover:bg-[#effcff]'
                }`}
              >
                <ArrowLeftRight size={15} />
                <span>Historial de Préstamos</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  historialTab === 'prestamos' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {prestamosData.filter(p => p.id_beneficiario === selectedBeneficiary.id_beneficiario).length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setHistorialTab('fisioterapia')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-black text-xs transition-all ${
                  historialTab === 'fisioterapia'
                    ? 'bg-[#5ba4c7] text-white shadow-md shadow-[#5ba4c7]/20'
                    : 'text-slate-600 hover:bg-[#effcff]'
                }`}
              >
                <Activity size={15} />
                <span>Historial Fisioterapéutico</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  historialTab === 'fisioterapia' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {fisioterapiaData.filter(c => 
                    (c.id_beneficiario && c.id_beneficiario === selectedBeneficiary.id_beneficiario) ||
                    (c.identificacion && selectedBeneficiary.identificacion && c.identificacion.trim().toLowerCase() === selectedBeneficiary.identificacion.trim().toLowerCase()) ||
                    (c.beneficiario && selectedBeneficiary.nombre_completo && c.beneficiario.trim().toLowerCase() === selectedBeneficiary.nombre_completo.trim().toLowerCase())
                  ).length}
                </span>
              </button>
            </div>

            {/* VISTA 1: Historial de préstamos */}
            {historialTab === 'prestamos' && (
              <div className="bg-white border border-[#9bd8ea]/70 rounded-[30px] p-6 shadow-md shadow-[#5ba4c7]/10 animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h5 className="text-xl font-black text-slate-900">
                      Historial de Préstamos
                    </h5>
                    <p className="text-xs text-slate-500 font-bold mt-1">
                      Aparatos ortopédicos solicitados y devueltos por el beneficiario.
                    </p>
                  </div>

                  <span className="px-3 py-1.5 rounded-full bg-[#5ba4c7]/10 text-[#5ba4c7] text-xs font-black">
                    {
                      prestamosData.filter(
                        p => p.id_beneficiario === selectedBeneficiary.id_beneficiario
                      ).length
                    } registros
                  </span>
                </div>

                <div className="max-h-[340px] overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-[#9bd8ea] scrollbar-track-transparent">
                  {(() => {
                    const historial = prestamosData.filter(
                      p => p.id_beneficiario === selectedBeneficiary.id_beneficiario
                    );

                    if (historial.length === 0) {
                      return (
                        <div className="bg-[#f1fbfe] border border-[#9bd8ea]/60 rounded-2xl p-8 text-center">
                          <p className="text-sm text-slate-500 font-bold">
                            No tiene préstamos registrados.
                          </p>
                        </div>
                      );
                    }

                    return historial.map((prestamo, index) => (
                      <div
                        key={index}
                        className="bg-[#f1fbfe] border border-[#9bd8ea]/60 rounded-2xl p-5 hover:border-[#5ba4c7] hover:bg-white transition-all"
                      >
                        <div className="flex items-center justify-between gap-4 mb-3">
                          <span className="font-black text-slate-900 text-base">
                            {prestamo.nombre_articulo}
                          </span>

                          <span
                            className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              prestamo.estado_prestamo === 'Activo'
                                ? 'bg-[#94d6c6]/30 text-[#21a78a]'
                                : prestamo.estado_prestamo === 'Donado'
                                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                : 'bg-[#9bd8ea]/50 text-[#0f6f8b]'
                            }`}
                          >
                            {prestamo.estado_prestamo}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="bg-white/80 rounded-xl px-3 py-2 border border-white">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Préstamo
                            </p>
                            <p className="text-xs font-bold text-slate-700 mt-0.5">
                              {new Date(prestamo.fecha_prestamo).toLocaleDateString('es-MX')}
                            </p>
                          </div>

                          <div className="bg-white/80 rounded-xl px-3 py-2 border border-white">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              {prestamo.estado_prestamo === 'Donado' ? 'Condición' : 'Devolución'}
                            </p>
                            <p className={`text-xs font-bold mt-0.5 ${prestamo.estado_prestamo === 'Donado' ? 'text-purple-700 font-black' : 'text-slate-700'}`}>
                              {prestamo.estado_prestamo === 'Donado' 
                                ? 'Donación Permanente' 
                                : new Date(prestamo.fecha_limite_devolucion).toLocaleDateString('es-MX')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}

            {/* VISTA 2: Historial Fisioterapéutico */}
            {historialTab === 'fisioterapia' && (
              <div className="bg-white border border-[#9bd8ea]/70 rounded-[30px] p-6 shadow-md shadow-[#5ba4c7]/10 animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h5 className="text-xl font-black text-slate-900 flex items-center gap-2">
                      <Activity size={20} className="text-[#5ba4c7]" />
                      Historial Fisioterapéutico
                    </h5>
                    <p className="text-xs text-slate-500 font-bold mt-1">
                      Consultas, diagnósticos y evolución clínica de terapia física.
                    </p>
                  </div>

                  {(() => {
                    const totalSesiones = fisioterapiaData.filter(c => 
                      (c.id_beneficiario && c.id_beneficiario === selectedBeneficiary.id_beneficiario) ||
                      (c.identificacion && selectedBeneficiary.identificacion && c.identificacion.trim().toLowerCase() === selectedBeneficiary.identificacion.trim().toLowerCase()) ||
                      (c.beneficiario && selectedBeneficiary.nombre_completo && c.beneficiario.trim().toLowerCase() === selectedBeneficiary.nombre_completo.trim().toLowerCase())
                    ).length;

                    return (
                      <span className="px-3 py-1.5 rounded-full bg-[#5ba4c7]/10 text-[#5ba4c7] text-xs font-black">
                        {totalSesiones} consultas
                      </span>
                    );
                  })()}
                </div>

                <div className="max-h-[340px] overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-[#9bd8ea] scrollbar-track-transparent">
                  {(() => {
                    const historialFisio = fisioterapiaData.filter(c => 
                      (c.id_beneficiario && c.id_beneficiario === selectedBeneficiary.id_beneficiario) ||
                      (c.identificacion && selectedBeneficiary.identificacion && c.identificacion.trim().toLowerCase() === selectedBeneficiary.identificacion.trim().toLowerCase()) ||
                      (c.beneficiario && selectedBeneficiary.nombre_completo && c.beneficiario.trim().toLowerCase() === selectedBeneficiary.nombre_completo.trim().toLowerCase())
                    );

                    if (historialFisio.length === 0) {
                      return (
                        <div className="bg-[#f1fbfe] border border-[#9bd8ea]/60 rounded-2xl p-8 text-center space-y-3">
                          <p className="text-sm text-slate-500 font-bold">
                            Este paciente no tiene consultas de fisioterapia registradas.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBeneficiary(null);
                              onNavigate('fisioterapia');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5ba4c7] hover:bg-[#4a8ba9] text-white text-xs font-bold rounded-xl transition-all shadow-sm"
                          >
                            <Plus size={15} />
                            <span>Crear consulta en Fisioterapia</span>
                          </button>
                        </div>
                      );
                    }

                    return historialFisio.map((cita) => (
                      <div
                        key={cita.id}
                        className="bg-[#f1fbfe] border border-[#9bd8ea]/60 rounded-2xl p-5 hover:border-[#5ba4c7] hover:bg-white transition-all space-y-3"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="font-black text-slate-900 text-base">
                            {cita.tratamiento}
                          </span>

                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${
                              cita.estado === 'Asistió'
                                ? 'bg-[#3da562]/20 text-[#236b3f] border border-[#3da562]/30'
                                : cita.estado === 'Faltó'
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-[#ffda99]/60 text-[#7c2d12] border border-[#ffda99]'
                            }`}
                          >
                            {cita.estado}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="bg-white/80 rounded-xl px-3 py-2 border border-white">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Fecha y Hora
                            </p>
                            <p className="text-xs font-bold text-slate-700 mt-0.5">
                              {cita.fecha} • {cita.hora}
                            </p>
                          </div>

                          <div className="bg-white/80 rounded-xl px-3 py-2 border border-white">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Avance del Tratamiento
                            </p>
                            <p className="text-xs font-bold text-slate-700 mt-0.5">
                              Sesión {cita.sesionActual} de {cita.sesionTotal}
                            </p>
                          </div>
                        </div>

                        {cita.notas && (
                          <div className="bg-white/90 rounded-xl p-3 border border-[#9bd8ea]/40 text-xs text-slate-700 font-medium leading-relaxed">
                            <span className="font-bold text-slate-800 block text-[10px] uppercase text-[#5ba4c7] tracking-wider mb-1">
                              Notas de Evolución
                            </span>
                            {cita.notas}
                          </div>
                        )}
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  </div>
)}
    </div>
  );
};



export default Beneficiarios;