# LucasKart 64. Needs libdragon (preview branch) and Tiny3D installed in $(N64_INST).
BUILD_DIR=build
T3D_INST?=../tiny3d
include $(N64_INST)/include/n64.mk
include $(T3D_INST)/t3d.mk
N64_CFLAGS += -std=gnu2x -O2 -Wno-unused-value -Wno-misleading-indentation $(EXTRA)
NAME?=LucasKart64
src=$(wildcard src/*.c)
png=$(wildcard assets/*.png)
conv=$(addprefix filesystem/,$(notdir $(png:%.png=%.sprite))) filesystem/small.font64 filesystem/text.font64 filesystem/title.font64 filesystem/huge.font64
all: $(NAME).z64
	python3 tools/checksum.py $(NAME).z64
filesystem/%.sprite: assets/%.png
	$(N64_MKSPRITE) -c 1 $(if $(findstring .i8,$@),-f I8,-f RGBA16 -D ORDERED) -o filesystem $<
FD=$(FONT_DIR)
FONT_DIR?=fonts
define font
filesystem/$(1).font64: $(FD)/$(2)
	cp $(FD)/$(2) build/$(1).ttf && $(N64_MKFONT) --size $(3) $(4) -o filesystem build/$(1).ttf
endef
$(eval $(call font,small,RaceText.ttf,11,--outline 1))
$(eval $(call font,text,RaceText.ttf,13,--outline 1))
$(eval $(call font,title,RaceDisplay.ttf,17,--outline 1))
$(eval $(call font,huge,RaceDisplay.ttf,29,--outline 2))
$(BUILD_DIR)/$(NAME).dfs: $(conv) $(wildcard filesystem/*/*)
$(BUILD_DIR)/$(NAME).elf: $(src:%.c=$(BUILD_DIR)/%.o)
$(NAME).z64: N64_ROM_TITLE="LucasKart 64"
$(NAME).z64: N64_ROM_SAVETYPE=eeprom4k
$(NAME).z64: N64_ROM_REGIONFREE=1
$(NAME).z64: N64_ROM_REGION=P
$(NAME).z64: $(BUILD_DIR)/$(NAME).dfs
clean:
	rm -rf build *.z64
-include $(wildcard $(BUILD_DIR)/src/*.d)
