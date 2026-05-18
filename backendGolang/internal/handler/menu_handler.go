package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"backendGolang/internal/model"
	"backendGolang/internal/repository"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

type MenuHandler struct {
	repo *repository.MenuRepo
}

func NewMenuHandler(repo *repository.MenuRepo) *MenuHandler {
	return &MenuHandler{repo: repo}
}

func (h *MenuHandler) Register(r chi.Router) {
	r.Get("/menus", h.FindAll)
	r.Get("/menus/roots", h.FindRoots)
	r.Get("/menus/{id}", h.FindOne)
	r.Get("/menus/{id}/subtree", h.FindSubtree)
	r.Post("/menus", h.Create)
	r.Put("/menus/{id}", h.Update)
	r.Delete("/menus/{id}", h.Delete)
	r.Patch("/menus/{id}/move", h.Move)
	r.Patch("/menus/{id}/reorder", h.Reorder)
}

// GET /menus
func (h *MenuHandler) FindAll(w http.ResponseWriter, r *http.Request) {
	tree, err := h.repo.FindAll(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, tree)
}

// GET /menus/roots
func (h *MenuHandler) FindRoots(w http.ResponseWriter, r *http.Request) {
	tree, err := h.repo.FindAll(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, tree)
}

// GET /menus/{id}
func (h *MenuHandler) FindOne(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid UUID")
		return
	}
	m, err := h.repo.FindOne(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "menu not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, m)
}

// GET /menus/{id}/subtree
func (h *MenuHandler) FindSubtree(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid UUID")
		return
	}
	tree, err := h.repo.FindSubtree(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "menu not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, tree)
}

// POST /menus
func (h *MenuHandler) Create(w http.ResponseWriter, r *http.Request) {
	var dto model.CreateMenuDTO
	if err := json.NewDecoder(r.Body).Decode(&dto); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}
	if dto.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}
	m, err := h.repo.Create(r.Context(), dto)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, m)
}

// PUT /menus/{id}
func (h *MenuHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid UUID")
		return
	}
	var dto model.UpdateMenuDTO
	if err := json.NewDecoder(r.Body).Decode(&dto); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}
	m, err := h.repo.Update(r.Context(), id, dto)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "menu not found")
		return
	}
	if errors.Is(err, repository.ErrCircular) {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, m)
}

// DELETE /menus/{id}
func (h *MenuHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid UUID")
		return
	}
	err = h.repo.Delete(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "menu not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// PATCH /menus/{id}/move
func (h *MenuHandler) Move(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid UUID")
		return
	}
	var dto model.MoveMenuDTO
	if err := json.NewDecoder(r.Body).Decode(&dto); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}
	m, err := h.repo.Move(r.Context(), id, dto)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "menu not found")
		return
	}
	if errors.Is(err, repository.ErrCircular) {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, m)
}

// PATCH /menus/{id}/reorder
func (h *MenuHandler) Reorder(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid UUID")
		return
	}
	var body struct {
		NewOrder int `json:"newOrder"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}
	m, err := h.repo.Reorder(r.Context(), id, body.NewOrder)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "menu not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, m)
}

// ─── Helpers ──────────────────────────────────────

func parseID(r *http.Request) (uuid.UUID, error) {
	return uuid.Parse(chi.URLParam(r, "id"))
}

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"statusCode": status,
		"message":    msg,
	})
}