import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../lib/firebase";
import { signOut } from "firebase/auth";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
} from "firebase/firestore";

export default function Dashboard() {
  const navigate = useNavigate();
  const user = auth.currentUser;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estados do formulário de novo item
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Grãos");
  const [quantity, setQuantity] = useState(1);
  const [minQuantity, setMinQuantity] = useState(1);

  // Abas, Busca e Edição
  const [activeTab, setActiveTab] = useState("estoque");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [editingItem, setEditingItem] = useState(null);

  // Sincronização em tempo real com o Firestore baseada no usuário logado
  useEffect(() => {
    if (!user) {
      navigate("/");
      return;
    }

    const q = query(collection(db, "items"), where("userId", "==", user.uid));

    // onSnapshot escuta alterações no banco em tempo real
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const itemsList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setItems(itemsList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, navigate]);

  // Adicionar item na nuvem
  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      await addDoc(collection(db, "items"), {
        userId: user.uid,
        name,
        category,
        quantity: Number(quantity),
        minQuantity: Number(minQuantity),
        createdAt: Date.now(),
      });

      setName("");
      setQuantity(1);
      setMinQuantity(1);
    } catch (error) {
      console.error("Erro ao adicionar item:", error);
    }
  };

  // Atualizar quantidade (+ ou -) na nuvem
  const updateQuantity = async (id, currentQty, delta) => {
    const newQty = currentQty + delta;
    const finalQty = newQty < 0 ? 0 : newQty;

    try {
      const itemRef = doc(db, "items", id);
      await updateDoc(itemRef, { quantity: finalQty });
    } catch (error) {
      console.error("Erro ao atualizar quantidade:", error);
    }
  };

  // Deletar item da nuvem
  const deleteItem = async (id) => {
    try {
      await deleteDoc(doc(db, "items", id));
    } catch (error) {
      console.error("Erro ao deletar item:", error);
    }
  };

  // Salvar edição na nuvem
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;

    try {
      const itemRef = doc(db, "items", editingItem.id);
      await updateDoc(itemRef, {
        name: editingItem.name,
        category: editingItem.category,
        quantity: Number(editingItem.quantity),
        minQuantity: Number(editingItem.minQuantity),
      });
      setEditingItem(null);
    } catch (error) {
      console.error("Erro ao salvar edição:", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const filteredItems = items.filter((item) => {
    const matchesName = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === "Todos" || item.category === selectedCategory;
    return matchesName && matchesCategory;
  });

  const shoppingList = items.filter(
    (item) => item.quantity <= item.minQuantity,
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-600 font-medium">
          Carregando sua despensa na nuvem...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col relative">
      <header className="bg-emerald-600 text-white shadow-md px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="text-2xl">🛒</span>
          <h1 className="text-xl font-bold">
            Despensa Inteligente ({user?.displayName || "Minha Conta"})
          </h1>
        </div>
        <button
          onClick={handleLogout}
          className="text-sm bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg transition"
        >
          Sair
        </button>
      </header>

      <div className="bg-white border-b border-gray-200 px-6 flex space-x-4">
        <button
          onClick={() => setActiveTab("estoque")}
          className={`py-3 font-medium border-b-2 transition ${
            activeTab === "estoque"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          📦 Meu Estoque ({items.length})
        </button>
        <button
          onClick={() => setActiveTab("compras")}
          className={`py-3 font-medium border-b-2 transition relative ${
            activeTab === "compras"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          📝 Lista de Compras
          {shoppingList.length > 0 && (
            <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
              {shoppingList.length}
            </span>
          )}
        </button>
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6">
        {activeTab === "estoque" ? (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                Adicionar Novo Item ao Armário
              </h2>
              <form
                onSubmit={handleAddItem}
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3"
              >
                <input
                  type="text"
                  placeholder="Nome do produto"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="p-2.5 border rounded-lg md:col-span-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Grãos">Grãos</option>
                  <option value="Temperos">Temperos</option>
                  <option value="Limpeza">Limpeza</option>
                  <option value="Higiene">Higiene</option>
                  <option value="Outros">Outros</option>
                </select>
                <input
                  type="number"
                  placeholder="Qtd Atual"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="number"
                  placeholder="Qtd Mínima"
                  min="0"
                  value={minQuantity}
                  onChange={(e) => setMinQuantity(e.target.value)}
                  className="p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg text-sm transition"
                >
                  Adicionar
                </button>
              </form>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="🔍 Buscar produto no armário..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 p-3 bg-white border rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
              />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="p-3 bg-white border rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
              >
                <option value="Todos">Todas as Categorias</option>
                <option value="Grãos">Grãos</option>
                <option value="Temperos">Temperos</option>
                <option value="Limpeza">Limpeza</option>
                <option value="Higiene">Higiene</option>
                <option value="Outros">Outros</option>
              </select>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-100 font-semibold text-gray-700">
                Itens no Armário ({filteredItems.length})
              </div>
              {filteredItems.length === 0 ? (
                <p className="p-6 text-center text-gray-500">
                  Nenhum produto encontrado na nuvem.
                </p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredItems.map((item) => {
                    const isLow = item.quantity <= item.minQuantity;
                    return (
                      <div
                        key={item.id}
                        className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-gray-50 transition"
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-gray-800">
                              {item.name}
                            </span>
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                              {item.category}
                            </span>
                            {isLow && (
                              <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded font-semibold">
                                ⚠️ Acabando
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-gray-400">
                            Mínimo ideal: {item.minQuantity}
                          </span>
                        </div>

                        <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                          <div className="flex items-center space-x-2 border rounded-lg overflow-hidden bg-white">
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.quantity, -1)
                              }
                              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold transition"
                            >
                              -
                            </button>
                            <span className="px-3 text-sm font-semibold text-gray-800">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.quantity, 1)
                              }
                              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold transition"
                            >
                              +
                            </button>
                          </div>

                          <button
                            onClick={() => setEditingItem({ ...item })}
                            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-1.5 rounded-lg transition"
                          >
                            Editar
                          </button>

                          <button
                            onClick={() => deleteItem(item.id)}
                            className="text-gray-400 hover:text-red-500 transition text-sm px-2"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">
              Lista de Compras (Sincronizada)
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Estes itens atingiram ou ficaram abaixo da quantidade mínima.
              Perfeito para abrir no mercado!
            </p>

            {shoppingList.length === 0 ? (
              <div className="text-center py-12 text-emerald-600 font-medium bg-emerald-50 rounded-xl">
                🎉 Tudo sob controle! Nenhum item precisa ser comprado no
                momento.
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {shoppingList.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex justify-between items-center"
                  >
                    <div>
                      <span className="font-semibold text-gray-800">
                        {item.name}
                      </span>
                      <span className="text-xs text-gray-500 ml-2">
                        ({item.category})
                      </span>
                    </div>
                    <div className="text-sm bg-red-50 text-red-700 px-3 py-1 rounded-lg font-medium">
                      Tem apenas: {item.quantity} un (Mín: {item.minQuantity})
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      {editingItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              Editar Produto
            </h3>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Nome
                </label>
                <input
                  type="text"
                  value={editingItem.name}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, name: e.target.value })
                  }
                  className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Categoria
                </label>
                <select
                  value={editingItem.category}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, category: e.target.value })
                  }
                  className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Grãos">Grãos</option>
                  <option value="Temperos">Temperos</option>
                  <option value="Limpeza">Limpeza</option>
                  <option value="Higiene">Higiene</option>
                  <option value="Outros">Outros</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                    Qtd Atual
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingItem.quantity}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        quantity: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                    Qtd Mínima
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingItem.minQuantity}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        minQuantity: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2.5 rounded-lg text-sm transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg text-sm transition"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
